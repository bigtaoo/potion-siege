# Potion Siege

## File size

- No file under `src/`, `scripts/` or `server/` goes over **500 lines**, test files included.
- New code goes into a new module, split by what it does, not into whichever file is nearest.
- A test file splits along the modules it tests.
- CI enforces this: `npm run check:filelength` (scripts/checkFileLength.mjs, part of `npm run check`). Every file is at 500 or under, so its BASELINE is empty.

## Lint and line width

- `npm run lint` (eslint.config.js) has correctness rules only. Fix what it reports; don't disable a rule or add an eslint-disable for it. A switch that handles some cases on purpose ends in a commented `default:`.
- No line over 160 characters. `npm run check:linewidth` holds the older ones per file in scripts/lineWidthBaseline.json; a count only goes down (`npm run check:linewidth -- --lower` after breaking some), never up.
