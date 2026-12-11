# Contributing

Thanks for helping. This project is a parametric building design tool: one `BuildingModel` drives every output, so most changes touch the model, a module, or a region table. Read `CLAUDE.md` for the architecture first.

## Set up

```bash
npm install          # also installs the husky pre-commit hook
npm test             # unit tests (Vitest), with one automatic retry for a known load flake
npm run lint         # ESLint; the pre-commit hook runs it and blocks commits on errors
```

Node 22 is the version CI uses. Use it locally to avoid surprises.

## Run the app

| Command | What it does |
| --- | --- |
| `npm start` | CLI report for the reference tower; exports documents to `./output` |
| `npm start -- --params examples/sydney-commercial-25-storey.json` | CLI report from a parameter file |
| `npm start -- --format json --params <file>` | Machine-readable summary, no report |
| `npm start -- --batch examples/templates --out <dir>` | Summary JSON for every parameter file in a folder |
| `npm start -- --init office-mid-rise-8-storey` | Copy a typology template to the current folder |
| `npm run web` | Web GUI and API on `http://localhost:3737` (`PORT` or `--port` to change) |
| `npm run demo` | Start the GUI with a prefilled design and open it in the browser |

## Tests and coverage

- Unit tests live in `tests/`, one file per module or area (`tests/*.test.js`).
- `npm run test:coverage` enforces a coverage floor on `src/`. The floor is set a few points below the current figures in `vitest.config.js`. Raise it when coverage rises; do not lower it to get a change through.
- `npm run test:e2e` runs a browser smoke test (Playwright). It needs the browsers installed.
- Golden files in `tests/fixtures/golden/` pin BOQ, cost and carbon totals for the examples. If a change is meant to move a total, regenerate them with `UPDATE_GOLDEN=1 npm test` and say why in the pull request.

## Regions and data

Standards, loads, hazard defaults and pricing live in the region catalogue under `src/regions/`. Every number carries a status (`cited`, `indicative` or `user`) and, where one exists, a source. Do not add a value without one of those. See `docs/regions.md`.

Site data (height limits, parcels, hazard zones) uses the GeoJSON format in `docs/site-data.md`.

## Pull requests

- Keep one change per pull request, with tests for new behaviour.
- Run `npm test`, `npm run lint` and `npm run test:coverage` before pushing.
- Describe what you checked by hand, especially anything in the GUI, since the browser tests cover only the smoke path.
- Update `TODO.md` when you finish a listed item.

## Where things are

| Path | Contents |
| --- | --- |
| `src/core/` | `BuildingModel`, materials and BOQ, request validation, OpenAPI spec |
| `src/modules/` | Engineering, cost, carbon, site and viewer modules |
| `src/output/` | Trade packs, reports and consent packs |
| `src/regions/` | Region catalogue and profiles |
| `server.js` | Express API under `/api/v1` |
| `public/index.html` | Web GUI |
| `examples/` | Starter designs and typology templates |
| `docs/` | Reference documents; `docs/archive/` holds older notes |
