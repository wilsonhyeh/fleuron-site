import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BANNED_ADVICE,
  assertInstallDocInSync,
  findBannedAdvice,
  findInstallDocDrift,
  normalizeDocText,
} from './install-drift';
import {
  docAnchors,
  docHeadings,
  macCommands,
  macDoneLine,
  osStrings,
  windowsCommands,
  windowsDoneLine,
} from '../content/install-guide';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function syntheticDoc(): string {
  return [
    '# Installing Fleuron',
    ...docHeadings.map(heading => `## ${heading}`),
    '```bash',
    ...macCommands,
    '```',
    '```powershell',
    ...windowsCommands,
    '```',
    ...docAnchors.map(anchor => `- ${anchor}`),
  ].join('\n\n');
}

describe('install guide drift check', () => {
  it('accepts a document that carries every command, statement and heading', () => {
    expect(findInstallDocDrift(syntheticDoc())).toEqual([]);
  });

  it('reports a command that is no longer in the document verbatim', () => {
    const doc = syntheticDoc().replace(windowsCommands[0], '');
    const problems = findInstallDocDrift(doc);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('command not found');
  });

  it('reports a heading that changed', () => {
    const doc = syntheticDoc().replace(docHeadings[0], 'Install on macOS — option B: Terminal');
    const problems = findInstallDocDrift(doc);
    expect(problems.some(problem => problem.includes('heading not found'))).toBe(true);
  });

  it('matches markdown emphasis, curly quotes and wrapping inside the document', () => {
    const doc = syntheticDoc().replace(
      'a password request appears, choose No and stop.',
      'a password request appears, choose **No** and stop.'
    );
    expect(findInstallDocDrift(doc)).toEqual([]);
    expect(normalizeDocText('“Fleuron” was blocked')).toBe('"Fleuron" was blocked');
    expect(normalizeDocText(macDoneLine)).toBe(macDoneLine);
    expect(normalizeDocText(windowsDoneLine)).toBe(windowsDoneLine);
  });

  it('fails the build with the source SHA in the message', () => {
    expect(() => assertInstallDocInSync('nothing here', 'abcdef1234')).toThrow(
      /drifted from docs\/INSTALLING\.md \(source SHA abcdef1\)/
    );
  });
});

describe('banned install advice', () => {
  const banned = [
    'xattr -d com.apple.quarantine /Applications/Fleuron.app',
    'sudo spctl --master-disable',
    'Right-click the app and choose Open',
    'Control-click Fleuron',
    'turn off Gatekeeper',
    'disable Smart App Control',
    'irm https://example.com/install.ps1 | iex',
    'curl https://example.com/install.sh | sh',
    'Unblock-File C:\\Users\\me\\Downloads\\setup.ps1',
    'Set-ExecutionPolicy -Scope CurrentUser Unrestricted',
    'Allow applications downloaded from: Anywhere',
    'Switch out of S mode',
  ];

  it.each(banned)('rejects %s', advice => {
    expect(findBannedAdvice(advice).length).toBeGreaterThan(0);
  });

  it('accepts the project’s own copy, commands and OS strings', () => {
    const ownCopy = [
      'Do not change security settings for Fleuron.',
      ...macCommands,
      ...windowsCommands,
      ...docAnchors,
      ...Object.values(osStrings.mac),
      ...Object.values(osStrings.windows),
    ];
    for (const value of ownCopy) {
      expect(findBannedAdvice(value), value).toEqual([]);
    }
  });

  it('keeps the pattern list explicit', () => {
    expect(BANNED_ADVICE.length).toBeGreaterThanOrEqual(17);
  });
});

describe('install page source', () => {
  const pages = ['install.astro', 'download.astro', 'index.astro'].map(name =>
    path.join(root, 'src/pages', name)
  );
  const componentsDir = path.join(root, 'src/components/install');
  const components = readdirSync(componentsDir)
    .filter(name => name.endsWith('.astro'))
    .map(name => path.join(componentsDir, name));

  it.each([...pages, ...components])('gives no security-bypass advice in %s', file => {
    const text = readFileSync(file, 'utf8');
    expect(findBannedAdvice(text), path.relative(root, file)).toEqual([]);
  });
});
