import { docAnchors, docHeadings, macCommands, windowsCommands } from '../content/install-guide';

/**
 * The site's install page is purpose-built (pictures, one action per step), but
 * docs/INSTALLING.md in the app repository stays the source of truth. Every
 * build compares the strings the page relies on with the live document and
 * fails on drift, so a deploy can never ship steps the doc no longer supports.
 */
export function normalizeDocText(s: string): string {
  return s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\*\*?|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findInstallDocDrift(markdown: string): string[] {
  const problems: string[] = [];
  const normalized = normalizeDocText(markdown);

  for (const command of [...macCommands, ...windowsCommands]) {
    if (!markdown.includes(command)) {
      problems.push(`command not found verbatim in INSTALLING.md: ${command}`);
    }
  }

  for (const anchor of docAnchors) {
    if (!normalized.includes(normalizeDocText(anchor))) {
      problems.push(`statement not found in INSTALLING.md: "${anchor}"`);
    }
  }

  const headings = markdown
    .split('\n')
    .filter(line => line.startsWith('## '))
    .map(line => line.slice(3).trim());

  for (const heading of docHeadings) {
    if (!headings.includes(heading)) {
      problems.push(`heading not found in INSTALLING.md: "## ${heading}"`);
    }
  }

  return problems;
}

export function assertInstallDocInSync(markdown: string, sha: string): void {
  const problems = findInstallDocDrift(markdown);
  if (problems.length === 0) {
    return;
  }
  throw new Error(
    `Build failed: /install/ has drifted from docs/INSTALLING.md (source SHA ${sha.slice(0, 7)}). ` +
      `Update src/content/install-guide.ts and the install page together:\n- ${problems.join('\n- ')}`
  );
}

/**
 * Advice this project will never give: working around an OS security feature
 * instead of using its own consent control. The app repository's contract
 * tests ban the same techniques in the installers.
 */
export const BANNED_ADVICE: readonly RegExp[] = [
  /\bxattr\b/i,
  /\bspctl\b/i,
  /\bcsrutil\b/i,
  /master-disable/i,
  /--noqtn/i,
  /-noverify/i,
  /right[- ]click/i,
  /control[- ]click/i,
  /ctrl[- ]click/i,
  /Unblock-File/i,
  /Set-ExecutionPolicy/i,
  /Invoke-Expression/i,
  /\|\s*iex\b/i,
  /\|\s*(ba|z)?sh\b/,
  /\b(disable|disabling|turn(ing)? off|switch(ing)? off|deactivate)\s+(the\s+)?(gatekeeper|smartscreen|smart app control|microsoft defender|defender|applocker|controlled folder access|system integrity protection)\b/i,
  /switch(ing)? out of S mode/i,
  /allow (apps|applications)( downloaded)? from:?\s*anywhere/i,
];

export function findBannedAdvice(text: string): string[] {
  return BANNED_ADVICE.filter(pattern => pattern.test(text)).map(pattern => pattern.source);
}
