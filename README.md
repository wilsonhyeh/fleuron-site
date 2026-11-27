# fleuron.study

Official front-door website for [Fleuron](https://github.com/wilsonhyeh/fleuron), the offline-first qualitative analysis app.

The desktop application source code, releases, and issue tracker live at [github.com/wilsonhyeh/fleuron](https://github.com/wilsonhyeh/fleuron).

## Development

```bash
npm install
npm run dev
```

## Quality gates

```bash
npm run build
npx astro check
npm run check:links
npm test
npm run check:contrast
npm run check:no-external
```

## Install guide and INSTALLING.md

`/install/` is purpose-built; its commands and statements live in `src/content/install-guide.ts`; every build compares them with `docs/INSTALLING.md` on the app repo's `main` branch (`src/lib/install-drift.ts`) and fails on drift, so a deploy never ships steps the doc no longer supports. When `INSTALLING.md` changes, update `install-guide.ts` and the page together.
