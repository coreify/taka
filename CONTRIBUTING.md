# Contributing

You need Node.js 22 or newer to run the tests. The published package supports Node.js 18.

```bash
npm install --ignore-scripts
npm test
```

| Command | What it does |
| --- | --- |
| `npm test` | Build, then run every test |
| `npm run test:unit` | Run the tests that do not need a build |
| `npm run lint` | Check the code style |
| `npm run typecheck` | Check the types |
| `npm run format` | Format the files |
| `npm run ci` | Run lint, types and tests, as GitHub does |

## Where things are

| Path | Contents |
| --- | --- |
| `src/core/numeric-string.ts` | Reads separators, signs and currency markers |
| `src/core/parse.ts` | `parseTaka`, `isTakaString`, `normalizeTakaInput` |
| `src/core/format.ts`, `src/core/compact.ts` | Full and short amounts |
| `src/core/subunits.ts` | Poisha |
| `src/react/index.tsx` | The React components, built as a separate entry |

Money bugs are quiet, so add a test with the exact text and the exact result for every fix.

## Releasing

Update the version and `CHANGELOG.md` together. When both reach `main`, GitHub creates the release from the changelog.

`npm publish` builds the package first. Never add an `install` or `postinstall` script; a test checks this.
