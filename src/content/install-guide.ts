// One source for every install-flow string the site shows.
// docAnchors/docHeadings/commands MUST appear in docs/INSTALLING.md (app repo);
// src/lib/install-drift.ts checks this on every build and fails on drift.
// osStrings are OS UI wording not quoted in INSTALLING.md; sources:
//   Apple: support.apple.com/guide/mac-help/mh40616, /mchleab3a043, support.apple.com/102445
//   Microsoft Defender SmartScreen dialog (Windows 10/11).
// confirm* strings are NOT verified for every macOS version; the figure caption says so.
export const macCommands = [
  String.raw`/usr/bin/curl --proto '=https' --proto-redir '=https' --tlsv1.2 -fsSL -o ~/fleuron-install-mac.sh https://github.com/wilsonhyeh/fleuron/releases/latest/download/install-mac.sh`,
  String.raw`/bin/bash ~/fleuron-install-mac.sh && rm ~/fleuron-install-mac.sh`,
] as const;

export const windowsCommands = [
  String.raw`& "$env:SystemRoot\System32\curl.exe" --proto '=https' --proto-redir '=https' --tlsv1.2 -fsSL -o "$env:USERPROFILE\fleuron-install-windows.ps1" https://github.com/wilsonhyeh/fleuron/releases/latest/download/install-windows.ps1`,
  String.raw`& "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy RemoteSigned -File "$env:USERPROFILE\fleuron-install-windows.ps1"; if ($LASTEXITCODE -eq 0) { Remove-Item -LiteralPath "$env:USERPROFILE\fleuron-install-windows.ps1" }`,
] as const;

export const macDoneLine =
  "fleuron-install: done. Open Fleuron from Applications. Later updates arrive through Fleuron's built-in updater.";
export const windowsDoneLine =
  "fleuron-install: done. Open Fleuron from the Start menu. Later updates arrive through Fleuron's built-in updater.";

export const osStrings = {
  mac: {
    notOpenedTitle: '\u201cFleuron\u201d Not Opened',
    notOpenedBody:
      'Apple could not verify \u201cFleuron\u201d is free of malware that may harm your Mac or compromise your privacy.',
    done: 'Done',
    moveToTrash: 'Move to Trash',
    settingsApp: 'System Settings',
    privacyPane: 'Privacy & Security',
    securitySection: 'Security',
    blockedLine: '\u201cFleuron\u201d was blocked to protect your Mac.',
    openAnyway: 'Open Anyway',
    confirmTitle: 'Open \u201cFleuron\u201d?',
    confirmBody: 'Apple is not able to verify that it is free from malware\u2026',
    olderDeveloper: 'cannot verify the developer',
  },
  windows: {
    title: 'Windows protected your PC',
    body:
      'Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk.',
    moreInfo: 'More info',
    appLabel: 'App:',
    publisherLabel: 'Publisher:',
    unknownPublisher: 'Unknown publisher',
    runAnyway: 'Run anyway',
    dontRun: "Don't run",
    uacQuestion: 'Do you want to allow this app to make changes to your device?',
  },
} as const;

export const docAnchors = [
  'Windows protected your PC',
  'Unknown publisher',
  'More info',
  'Run anyway',
  'It never asks for administrator credentials.',
  'Open Anyway',
  'System Settings → Privacy & Security',
  'cannot verify the developer',
  'The **Open Anyway** button appears only after a blocked launch, only for the last app macOS blocked, and only for about an hour. If it is gone, open Fleuron from Applications again, click the grey **Done** — never the blue **Move to Trash**, which deletes the app — and go straight back to **System Settings → Privacy & Security**.',
  'If Terminal asks for a password, press Control-C and stop.',
  'If a User Account Control prompt or a password request appears, choose No and stop.',
  'do not choose Run as administrator',
  macDoneLine,
  windowsDoneLine,
  'SECURITY STOP',
  'POLICY STOP',
  'No per-app bypass exists',
  'Fleuron does not support S mode',
  'Change any macOS security setting.',
  'Touch your studies.',
  'Ask for administrator rights or show a User Account Control prompt.',
  'These checks help verify file integrity and build provenance. They do not establish software safety or replace an OS publisher identity.',
] as const;

export const docHeadings = [
  'Install on macOS — option B: Terminal (checksum-verified)',
  'Install on Windows 11 — option B: PowerShell (checksum-verified)',
  'Stop here if…',
  'Advanced verification',
] as const;

const DOC = 'https://github.com/wilsonhyeh/fleuron/blob/main/docs/INSTALLING.md';
export const docLinks = {
  doc: DOC,
  macTerminal: `${DOC}#install-on-macos--option-b-terminal-checksum-verified`,
  windowsTerminal: `${DOC}#install-on-windows-11--option-b-powershell-checksum-verified`,
  stop: `${DOC}#stop-here-if`,
  advanced: `${DOC}#advanced-verification`,
  itDeployment: 'https://github.com/wilsonhyeh/fleuron/blob/main/docs/IT-DEPLOYMENT.md',
  installHelp: 'https://github.com/wilsonhyeh/fleuron/issues/new?template=install-help.yml',
  releases: 'https://github.com/wilsonhyeh/fleuron/releases',
} as const;
