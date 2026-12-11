# TPT Building Designer - Master Task List

Last Updated: 09/12/2026

---

## 🔴 HIGH PRIORITY - ENGINEERING FIXES

### Completed
- [x] Core parametric building model
- [x] Structural engineering engine
- [x] Facade designer
- [x] MEP systems
- [x] Fire engineering
- [x] Cost estimation
- [x] Carbon footprint calculator
- [x] Construction logistics
- [x] 3D Viewer
- [x] IFC Export (correction: the exporter wrote an empty DATA section and never produced usable entities. Rewritten so every entity is written with a valid reference; checked by tests/IFCExporter.test.js. Still coarse: slabs only, no columns, walls or cores)
- [x] Floor plan generator
- [x] Acoustic performance
- [x] Daylight analysis
- [x] Energy modelling
- [x] Lift traffic analysis
- [x] Code compliance checker
- [x] Crane lift scheduler
- [x] Smoke control design
- [x] Maintenance system
- [x] Fix cascade duplication — `_cascade()` method in BuildingModel.js
- [x] Fix server.js broken references — cleaned up on initial review
- [x] Add test infrastructure (Vitest + 29 unit tests)
- [x] Replace StructuralEngine hardcoded constants — real NZS 1170.2/1170.5 formulas
- [x] Add input validation on all parameters — `_validateAndSetParameters()` in BuildingModel
- [x] Create ModuleManager for automatic dependency-ordered cascade
- [x] Implement proper wind loading per NZS 1170.2 — `calculateWindLoading()` in StructuralEngine
- [x] Implement proper seismic loading per NZS 1170.5 — `calculateSeismicLoading()` in StructuralEngine
- [x] Add persistence layer (localStorage save/load) — auto-save on update, Save Version button
- [x] Fix PDF rendering (unicode/emoji transliteration instead of stripping)
- [x] Fix 3D update efficiency — `ThreeDViewer.update()` reuses scene/renderer/camera in-place
- [x] Wire compliance checks into actual engineering calculations — CodeComplianceChecker
- [x] API versioning for REST endpoints — `/api/v1/`, with 307 backward-compat redirects

---

---

## 🔎 PLATFORM REVIEW (2026-12-12) — OPEN TASKS

Source: read-only code audit. File references are leads to confirm, not verified facts.

### Phase 1: Bugs (do first)
- [x] DXF export from floor viewer posts `params` but server reads `parameters`, so the DXF is a default building (`src/modules/FloorLayoutViewer.js:477`, `server.js:443`) (fixed: viewer sends `parameters`)
- [x] Stored XSS: tender HTML interpolates `projectMeta` unescaped; check `</script>` escaping of embedded JSON (`src/modules/SubcontractorTenderEngine.js:25-30,47,92-94`) (fixed: escapeHtml for project fields, scriptJson for every value in the script block)
- [x] Remove `stack: error.stack` from client responses (`server.js:116,142`)
- [x] `/export-trade-pdf` and `/parse-tender-return` skip validation: missing fields give 500, and characters outside WinAnsi crash `drawText` (`server.js:172-345,373`) (fixed: body/field validation, sanitised unit text)
- [x] `/gis-context`: add fetch timeout, rate limit and `address` length/type check; upstream 429 currently becomes 500 (`server.js:462`, `GISContextLoader.js:128`) (fixed: 10 s timeout, 10 req/min per client, 200-char address limit, 429/502/504 passed through)
- [x] Server hardening: restrict CORS, bind to localhost by default, `PORT` env var, stop serving `/src`, resolve `public/` from `__dirname`, JSON error middleware (`server.js:21,24,499`) (done: CORS limited to localhost, HOST defaults to 127.0.0.1, paths resolved from __dirname, JSON error handler, 1 mb body limit. /src is kept because the GUI imports from it)
- [x] Floor viewer: crash when storeys drop below current level; rebuild level dropdown on refresh (`FloorLayoutViewer.js:164,207`)
- [x] Floor viewer: dispose on Esc/backdrop close, so the render loop and WebGL context are released (`index.html:1612-1646`) (fixed: mountDialog takes an onClose callback)
- [x] Floor viewer: arrow keys double-step when the level `<select>` has focus (`FloorLayoutViewer.js:294`)
- [x] Wheel zoom: honour `deltaMode` (Firefox line units) and make easing time-based (`SmoothZoom.js:59`, `FloorLayoutViewer.js:318`) (fixed in both FloorLayoutViewer and SmoothZoom)
- [x] Fit view clips corners on square plates; use 0.707 factor (`FloorLayoutViewer.js:871`)
- [x] Apply region on `/generate`, `/generate-trade-work-pack`, `/carbon-budget`, `/export-dxf`; keep query string in `/api` redirect (`server.js:492`) (partly: region validated on all four routes; trade pack pricing now runs under the region. /generate, /carbon-budget and /export-dxf validate the region but do not price with it, as they do not use pricing)
- [x] Minor: dispose new `ThreeDViewer` materials; escape `amenityType` before `innerHTML` (`FloorLayoutViewer.js:367-373`); tighten 0.5 m tolerance in `tests/FloorServiceRoutes.test.js:98` (done: amenity type escaped, test tolerance tightened to 0.05 m, ThreeDViewer geometries, materials and shared palette disposed)
- [x] Tests for `/export-dxf`, `/export-trade-pdf` and tender HTML escaping (tests/PlatformFixes.test.js, which starts the real server)
- [ ] Review and commit the uncommitted viewer work (`FloorLayoutViewer.js`, `FloorServiceRoutes.js`, `SmoothZoom.js`, `ThreeDViewer.js`, `FloorPlanGenerator.js`, `public/index.html`)

### Phase 2: Adoption and usability
- [x] Typology templates: office, residential, mixed-use, hotel as parameter files in `examples/`, plus a GUI "Start from template" picker (extend `#building-preset`) Partly done: four parameter files in examples/templates/ (office NZ, residential AU, hotel US, mixed-use UK); a GUI picker is still to do. Amenity mixes are not in the parameter files yet Done: the templates are in the existing building dropdown under 'Typology templates'. GET /api/v1/templates serves them from examples/templates (labels in index.json). Amenity floors are now in the template files (`amenities` key, e.g. `"0": "lobby"`), applied by createSkyscraper and by the GUI preset loader; invalid types or levels are refused
- [~] Add examples for seeded non-NZ regions (US, Singapore, etc.) Partly done: AU, US, UK and SG templates exist (SG: residential-tower-25-storey-sg.json, also in the batch run). Other seeded regions still to do
- [ ] One versioned project file (`.tptproject.json`): params, region overrides, carbon target, site data; used by GUI import/export, CLI `--params` and share links; publish a JSON schema
- [x] Share link: include region overrides, carbon target and site data; add size guard. Done: region edits (as a region profile), item rates and the carbon target are in the link and are validated on open; links over 6,000 characters are refused with a message. Site data is NOT in the link yet (it is a whole GeoJSON file, not a few values). Covered by an e2e check
- [x] CLI: `--list-regions`, `--list-examples`, `--init <template>`, `--format json`, `--formats pdf,xlsx,ifc,dxf`, `--watch`, printed output manifest Partly done: --list-regions, --list-examples, --init, --format json and --batch <dir> (a summary per design plus manifest.json) are in. --formats (pdf, xlsx, ifc, dxf) and the printed list of exported files are done. --watch is done (`--watch --params <file>` reruns when the file is saved; tested by editing a copy)
- [x] `npm run web`: `--port` and `PORT` support PORT env was already supported; --port flag still to do Done: npm run web -- --port <n>; invalid values exit with code 1 (tested).
- [x] Vendor three.js locally so the 3D view works offline (currently loads from unpkg, `index.html` ~499-508) Done: three, pdf-lib and uuid are served from node_modules (/vendor/...). exceljs still loads from esm.sh (no ESM build in node_modules); a test covers the vendored routes
- [x] Build CSS automatically on `npm start` / `npm run web` (or commit the bundle; `public/dist/` is gitignored) Done: prestart and preweb scripts run build:css before npm start and npm run web.
- [ ] Empty-state "load example" button in GUI
- [x] `npm run demo`: start server and open a prefilled design. Done: scripts/demo.mjs (`--params`, `--port`, `--no-open`); the design goes in the URL fragment, as with share links
- [x] Fix stale region list in `QUICKSTART.md:81` (11 listed; catalogue has 36) Done: list replaced with a pointer to --list-regions
- [~] Reframe README from NZ-centric to multi-region. Done: a regions note near the top, and the cost line no longer says "rate libraries (NZ/AU)". Module descriptions that name NZ standards are unchanged
- [x] Update CLAUDE.md and this file: `ThreeDViewer` and `FloorPlanGenerator` are no longer stubs (removed from the stub list in CLAUDE.md)
- [x] Move `notes.txt`, `history/`, `SETUP_RECOMMENDATIONS.md` out of the repo root (now in `docs/archive/`, moved with git mv)
- [x] Add `CONTRIBUTING.md`
- [~] Accessibility: tab roles, keyboard-reachable tooltips (`data-tip`), text alternative for the 3D canvas, `prefers-reduced-motion`. Done: reduced-motion rule in public/styles.css; the 3D view is a labelled region pointing to the statistics. Keyboard tooltips are done: tips show on focus, and the "?" help icons take focus. Still open: tab roles (not yet checked with a screen reader)
- [ ] Mobile: better layout below 900px (side panel is 40% height)

### Phase 3: Automation and API
- [x] OpenAPI spec generated from `RequestValidation`, served at `/api/v1/openapi.json` Done: src/core/OpenApiSpec.js, served at /api/v1/openapi.json. Enums come from RequestValidation. A test fails if a registered route is missing from the spec.
- [ ] BLOCKED: Expose `DesignOptimiser`, `DesignOptionComparator`, `SensitivityUncertaintyAnalysis` as `/optimise`, `/compare`, `/sensitivity` (add tests) Not exposed yet. DesignOptimiser scores designs with its own formulas, reads floorCount (the model uses storeys) and sets codeCompliance with Math.random(), so its output is not a building result. SensitivityUncertaintyAnalysis needs costEstimator, carbon, constructabilityReview and structural, which the server does not attach, and its parameter response is a linear placeholder. Fix the models first
- [x] Expose `IFCExporter` as `/export-ifc` Done: POST /api/v1/export-ifc. The exporter was rewritten first (see the IFC Export entry).
- [x] Batch run: `tpt run --batch examples/ --out dir`. Done as `npm start -- --batch <dir> --out <dir>` (there is no `tpt` command). Writes one summary JSON per design and a manifest.json; exits 1 if any design fails
- [ ] CI step: diff outputs against `examples/output` and comment on PRs. Not done: the golden tests already pin the totals (tests/golden.test.js), and commenting on PRs needs pull-request write permission that ci.yml does not grant. Decision needed before adding it
- [ ] Later: async jobs with IDs, webhooks, server-side project store

### Phase 4: Missing features and ideas
- [ ] Geometry generalisation: polygon footprint, podium plus tower, setbacks, taper/twist, orientation (touches all downstream modules)
- [ ] Open exports: glTF/GLB from the three.js scene; gbXML; CSV/JSON of BoQ, carbon and schedules; IFC property sets and quantities, validated in CI
- [ ] Scenario matrix report: options against cost, carbon and programme, in one Excel/PDF (uses `ParetoFront`)
- [ ] "Explain this number": provenance on outputs, linked to region value sources; confidence label on simplified modules (energy, daylight, fire, lift, wind)
- [ ] AI brief to design to compliance loop: project file plus compliance summary from a pasted brief (also needs the live API test below)
- [ ] Live data integrations: EPD (Environdec/EC3), pricing, P6 XER export
- [ ] Rhino/Speckle bridge and IFC import for site context

### Phase 5: Test debt
- [~] Direct tests for exporters (`DXFExporter`, `IFCExporter`), `SubcontractorTenderEngine`, `CostEstimationEngine`, `CarbonFootprintCalculator`, `ReportGenerator`, `GISContextLoader` (mock fetch). Done: DXFExporter, CostEstimationEngine, CarbonFootprintCalculator (tests/CostAndCarbonModules.test.js, tests/DXFExporter.test.js) and GISContextLoader with fetch stubbed (tests/GISContextLoader.test.js). ReportGenerator is now tested (tests/ReportGenerator.test.js). SubcontractorTenderEngine is now tested (tests/TenderEngine.test.js). Still open: IFCExporter has only its existing tests
- [ ] Test the remaining ~50 untested modules, starting with engineering modules (fire, lift, energy, daylight)
- [x] Coverage threshold in CI. CI runs `npm run test:coverage` (lines 35%, statements 35%, functions 30%, branches 33%; measured 39% / 38% / 34% / 37%). Update: the step goes through the retry wrapper in scripts/run-tests.mjs again (restored), so the known "reading 'config'" flake is retried once in CI, as it is locally
- [ ] Live API test of the AI assistant (still untested against the live API)

## 🛠 PLATFORM REVIEW — BUGS & FIXES

- [x] Fix Vitest load failure — `postcss.config.js` used Tailwind v3 plugin with Tailwind v4 (switched to `@tailwindcss/postcss`)
- [x] Fix `npm run build:css` — v4 CLI lives in `@tailwindcss/cli` (installed)
- [x] Fix GUI trade pack report — trade buttons sent the display label instead of the trade code, so the report had 0 line items (public/index.html)
- [x] Fix `/api/v1/carbon-budget` 500 — `StructuralEngine` / `FacadeDesigner` were imported as `default` but are named exports
- [x] Remove or fix `npm run generate` — points at missing `src/generate.js`; drop duplicate `npm run dev`
- [x] Return 400 with field-level errors on invalid input (`/generate` currently returns 200 + warning for `storeys: "abc"`)
- [x] Return 400 on malformed tender JSON in `/parse-tender-return` (currently 500)
- [x] Remove global region state in `server.js` — `materialsRegistry.setRegion()` races across concurrent requests; pass region per building
- [x] Split CLI from library — `src/index.js` runs at import time (console output + writes all reports) and is imported by the browser GUI (`public/index.html`). Move CLI to `src/cli.js`
- [x] Verify browser GUI loads and runs (`public/index.html` imports `src/index.js`; not browser-tested)
- [x] AI Assistant: Anthropic browser calls likely blocked by CORS — verify and add `anthropic-dangerous-direct-browser-access` or proxy via server; API key in `localStorage` is readable by any page script
- [x] `.gitignore` lists `TODO.md` but the file is tracked — remove the entry or untrack
- [x] Add `.catch` to `exportAllReports(...)` in `src/index.js`
- [x] Suppress/handle Node `localStorage` ExperimentalWarning on Node 22+ (module touches `localStorage` at load)

## 🛠 PLATFORM REVIEW — NEW BUGS FOUND

- [x] Accessibility auditor hard-codes NZS 4121 as the standard for every region (CLI prints "Compliance Standard: NZS 4121:2001" under AU)

## 🛠 PLATFORM REVIEW — LINT FIXES AND OPEN ITEMS

- [x] Fixed `RESTApiInterface` duplicate route key (GET and PUT on `/api/v1/building/parameters` overwrote each other)
- [x] Fixed `RESTApiInterface` PUT calling a `recalculate()` method that does not exist; now validates via `BuildingModel.updateParameter`
- [x] Fixed `TradePackGenerator` FACADE case declarations leaking across switch cases
- [x] Documented the empty `catch` in `DesignOptimiser`, which silently ignored comparison errors
- [x] Pre-commit hook: husky v9 (`prepare` script, `.husky/pre-commit` runs `npm run lint`). Blocks commits only on lint errors; warnings do not block
- [x] Cleared the 72 `no-unused-vars` warnings (lint now reports 0 warnings). Unused imports and a dead `hasWarnings` flag were removed rather than renamed
- [ ] Vitest "reading 'config'" failure (open): every test file fails at its first describe() with this error, in bursts. Seen again after the cache clear that appeared to fix it. It cleared on its own within minutes each time, and a single file run then passed with every reporter, so clearing node_modules/.vite is NOT the fix. Both bursts came shortly after files were created or edited and after e2e runs; no leftover node processes were found. Next step if it recurs: capture the full stack (reporter=json hides it), and check for an editor extension or antivirus touching the project. Seen a third time right after a CSS build, but 3 build-then-test runs and 5 plain runs passed, so the build is not the cause. Later occurrences: the failure hit every file on several runs in a row, then cleared without any change; the full suite passed on the next run with both the default fork pool and --pool=threads. Mitigation added (not a fix): `npm test` now runs `scripts/run-tests.mjs`, which retries once only when the exact "reading 'config'" load failure occurs with no tests run; a second failure is reported and fails the run. The retry path has not been exercised yet. Update (later session): on Node v26.13.1 (this machine) the suite failed to load on every run for a long stretch, with the message 'Vitest failed to find the current suite' and a DEP0205 warning from module.register(). CI uses Node 22, so a Node 22 comparison is the next check. Node 22 check run (v22.24.0, via npx node@22): the full suite passes (17 files, 242 tests), the test wrapper passes and lint is clean. One CLI test needed a longer timeout (the CLI takes about 2-3 s to load). Still to decide: pin Node 22 in package.json engines or .nvmrc.
- [x] `RESTApiInterface` was attached as `skyscraper.api` but no HTTP route or test used it: removed the attachment and the module (recoverable from git history)

## 🛠 PLATFORM REVIEW — FOUND IN BCF WORK

- [x] BCF "export" was JSON saved with a `.bcf` extension, not a zip with XML. Replaced with real BCF 2.1 output. Nothing in the CLI, GUI or server called it, so no caller changed

## 💡 FEATURE IDEAS — STATUS

- [x] Consent-aware massing from user-supplied data: GeoJSON height limits and parcel setbacks (src/modules/SiteDataImporter.js). Footprint is checked against the parcel bounding box, assuming a centred, rectangular parcel. Sample: tests/fixtures/site-data-sample.geojson
- [x] Built-in default assumptions for site data: no height limit, setbacks 8 m front / 5 m sides / 6 m rear (the CodeComplianceChecker defaults), parcel size unknown. Editable in the GUI; every check result says which values were assumed. These are NOT district-plan values
- [ ] Verify the hazard factors against NZS 1170.5 and NZS 1170.2. Findings so far: the NZ fallback seismicZoneFactor 0.4 is the Wellington zone value (NZS 1170.5:2004), while Auckland is about 0.13 (secondary sources; the zone table row was not checked). The NZ windLoadFactor 1.2 is not a zone value either. Changing the NZ fallback changes structural results, so it needs a decision on which value to use when no site file gives one. See https://www.building.govt.nz/managing-buildings/managing-earthquake-prone-buildings/how-the-earthquake-prone-building-system-works/z-values-seismic-risk
- [x] Test the site file importer on a real district-plan export: Auckland Height Variation Control layer for Takapuna (tests/fixtures/aup-height-takapuna.geojson, 5 features, converted with tools/site-data/esri-height-to-site-data.mjs). Found: features are MultiPolygon, heights are coded labels, and the importer needed changes for both. Rule J 4.2: a mapped height overrides the zone height, and the zone height is not in this layer. Source: services1.arcgis.com Height_Variation_Control (Auckland Council, CC BY 3.0 NZ per its metadata; verify)
- [x] Check the footprint against the real parcel outline: the footprint must stay inside the parcel polygon with the setback clear of every boundary (src/modules/SiteDataImporter.js footprintFit). Uses LINZ parcels (tests/fixtures/linz-parcels-takapuna.geojson). Setbacks are applied uniformly (largest of front, side, rear) because the frontage is not in the data
- [x] Footprint placement: choose best position (default, searches the parcel), centred on the parcel centroid, or offset east/north. Lot 41 DP 6879 is too small for a 20 m footprint with 5 m setbacks anywhere: its largest inscribed circle is about 10 m radius
- [ ] LINZ parcel licence: LINZ general terms are CC BY 4.0 with attribution "Sourced from LINZ. CC BY 4.0" (fixture updated). The NZ Property Boundaries page itself was not found, so confirm on data.linz.govt.nz before shipping. Ownership layers need a separate personal-data licence; do not use those
- [ ] Zone heights: sites with no height overlay need the base zone height (Unitary Plan Base Zone layer) before a height check means anything. Without it the check says the zone height is not in the data
- [ ] Other overlays that limit height (viewshafts, airport approach paths, precincts, transmission corridors) are not in the site data yet. Plan rule J 4.2 lists them; the source text is the Proposed Plan (notified 30 Sept 2013), so check the operative plan wording before relying on it
- [ ] Add the site check to the CLI report
- [x] Region-aware site data: assumptions are keyed by region (REGION_DEFAULTS; NZ populated, other regions start empty so checks report missing data). Changing the region in the GUI resets the assumptions. Regional wind and seismic defaults are looked up for the importer's region (StandardsRegistry.getRegionalFactorFor), without changing the global registry region
- [x] CLI site check: --site-data, --site=lat,lng, --placement and --offset print a SITE CHECK section (src/cli.js)
- [x] Site file format reference: docs/site-data.md
- [x] Site-specific wind and seismic from user-supplied hazard zones: the file's factors are used by StructuralEngine when a site is set, falling back to regional defaults. The factors are NOT checked against NZS 1170.2 / 1170.5 (the file is trusted)
- [x] Tool-using AI assistant (Anthropic): `get_building_summary` and `set_parameter` tools; out-of-range values rejected, not clamped; GUI refreshes after changes. Unit-tested with a scripted provider; NOT tested against the live API (no key here)
- [x] BCF 2.1 import and export: real `.bcf` zip archives with XML topics and comments (src/core/BcfArchive.js, BcfMarkup.js), verified with Python zipfile and xml.etree

### Global regions (plan: one editable catalogue, code families, ~20 researched jurisdictions)
Today four region tables disagree: standards (12 regions, StandardsRegistry), pricing (32, MaterialsRegistry), compliance (10, CodeComplianceChecker), site defaults (NZ only). The GUI offers 32 regions but the server rejects the ones missing from the 12 (e.g. JP, CA).
- [x] Phase 1: region catalogue in src/regions/ (generic baseline, families, 34 seeded countries; each group carries status cited/indicative/user and a source), resolve/list/validate, tests/Regions.test.js. Nothing reads it yet
- [x] Phase 2: StandardsRegistry, MaterialsRegistry pricing, CodeComplianceChecker and SiteDataImporter now read the catalogue; REGION_CODES comes from it (server accepts all 34 regions, e.g. JP and CA, which it used to reject); the GUI dropdown is built from it. Verified against pre-change snapshots: standards (12) and compliance (10) identical, pricing identical except EU and ID added at 1.0 (the old fallback). Regions without standards data (22 of 34) still price and check site data, but the CLI and createSkyscraper say "No standards data yet" until Phase 4
- [x] Phase 3: generic baseline (placeholder ISO standard names, loads and hazard, all labelled generic) is the GUI default; regions with no data of their own inherit it and say so (CLI warning, GUI note, `origin` on every group). New "Region data" sidebar section: edit standards, loads, hazard defaults and pricing factor, with validation, per-group badges (edited by you / generic placeholder / indicative / cited), saved in the browser, reset, export/import of a region profile file (src/regions/userProfile.js). Pricing edits and the dropdown region are now sent to the server (parameters.pricingFactor, 0.1 to 10). Fixed: the GUI never sent the region to the server unless Update was pressed; TW preset region was missing
- [ ] Region data panel does not yet edit compliance requirements, site defaults or traits; reports do not yet carry a data-status line (only the CLI and the panel do)
- [~] Phase 4 (partial): all 22 jurisdictions on the list (US CA MX BR UK DE FR IT ES NL JP CN KR IN SG HK AE SA AU NZ ZA ID) now have standard names. Each name has a source URL from the search results where one was found (standardSources), or null. Corrected contradicted seeded names: SG (CP 65 to SS EN Eurocodes, per the BCA), UK structural (BS 8110 to BS EN 1992-1-1), CN concrete (GB 50010-2010 to 2015), ID (SNI 1726:2019, SNI 2847:2019, SNI 1727:2020), IN seismic (IS 1893 Part 1:2016). NOT done: loads and hazard values for all countries except NZ and the 12 seeded ones (still generic placeholders); pricing factors are not cited; most standard names are still unchecked against official texts; NZ edition check (NZS 3101, NZS 1170.5) and the Chinese GB 50011 edition are open. Search quality was mixed: many results were Scribd copies or software vendors and were not used as sources
- [ ] Phase 4 follow-up: check each standard name against its official text; source loads and hazard values per country (and check the NZ hazard placeholder choice); add pricing source or mark indicative; show per-name sources in the GUI panel
- [x] Loads and hazard values, US/UK/NZ pass: new `valueSources` group gives a source per value ("loads.live" -> URL). US live load 2.40 kPa (office, 50 psf) sourced to the ICC 2024 IBC structural document; US snow and temperature stay seeded and indicative (ground snow is site-specific). NZ seismic 0.4 kept, sourced to MBIE Z-values page, which gives Wellington 0.40 and Auckland 0.13: DECISION NEEDED on whether NZ should default to 0.4 (Wellington) or a city preset. UK: no UK National Annex load table found in two searches, so UK loads and hazard are unchanged and unsourced; NZ live load 3.5 is unsourced (NZS 1170.1 table not found)
- [x] NZ default seismic factor: DECIDED (docs/regions.md, Decisions). Keep 0.4 (Wellington, the conservative fallback) and keep the Auckland 0.13 and Wellington 0.40 city presets beside it. No change to NZ results. Original question: choose the national default or add city presets (Auckland 0.13, Wellington 0.40), then change the NZ structural results if needed
- [~] Phase 5 (partial): docs/regions.md written (layers, statuses, origins, how to add a country, known gaps). Test for a missing status exists in tests/Regions.test.js. Still to do: a test that fails when a numeric value has no status is covered only for groups; site-data doc references checked
- [x] Cost: cite a cost index for pricing factors or mark them indicative. DECIDED: marked indicative (all 34 regions; docs/regions.md, Decisions). Citing a cost index per region is still open as a separate piece of work

## 🧪 PLATFORM REVIEW — AUTOMATION & USABILITY

- [x] CI workflow (GitHub Actions) — .github/workflows/ci.yml: tests + CLI smoke run + API smoke test
- [x] Browser smoke test (Playwright): load GUI, generate, export
- [x] Request validation for REST API — src/core/RequestValidation.js (hand-written, no new dependency); 13 unit tests; invalid trade/region/preset/type/lat/level return 400
- [x] CLI arguments: --params, --storeys, --width, --depth, --region, --out, --no-reports
- [x] Golden-file regression checks on BOQ totals, cost and carbon: `tests/golden.test.js` compares each `examples/*.json` against `tests/fixtures/golden/` (relative tolerance 1e-6; `UPDATE_GOLDEN=1` regenerates). Sabotage check done: a changed `boqTotalCost` fails with the key named
- [x] Add ESLint — `eslint.config.js`, `npm run lint` (0 errors, 0 warnings), runs in CI and in the pre-commit hook
- [x] Removed unused `tailwind.config.js` (Tailwind v4 ignores it; built CSS verified identical)

## 🚀 PLATFORM REVIEW — ADOPTION (EXAMPLES & TEMPLATES)

- [x] `examples/` parameter files (4 starter designs, see examples/README.md)
- [x] Committed sample outputs (`examples/output/`) — PDFs, BOQ, tender pack viewable without installing
- [x] Role-based "start here" guides: developer, quantity surveyor, subcontractor, consent officer
- [x] Subcontractor starter kit: sample tender pack + blank .subprofile per trade (examples/subcontractor/)
- [x] 5-minute first-tower walkthrough in README with screenshot/GIF
- [x] "From a brief" onboarding wizard in GUI: header button → paste brief → AI suggests storeys/footprint/floor height → preview → apply. Region is not changed by the wizard (it also changes pricing). Covered by a mocked-provider e2e check

## 💡 PLATFORM REVIEW — FEATURE IDEAS

- [x] Shareable design links: "Copy Share Link" button; parameters in the URL fragment, never sent to a server (tested in browser)
- [x] Consent-aware massing — user-supplied site file checked after a GIS lookup (GUI shows breaches). The GIS lookup itself does not supply height limits or setbacks
- [x] Site-specific wind and seismic inputs from user-supplied hazard zones at the looked-up site (not checked against the standard)
- [x] Pareto comparison: `--sweep a:b:c` on the CLI, cost and carbon per m² vs lettable area (table, not a GUI chart)
- [x] Tool-using AI assistant — chat can apply parameter changes, not just answer questions
- [x] BCF 2.1 import and export: done (see the PLATFORM REVIEW section)

---

## 🟡 IN PROGRESS — NEW FEATURES

### Core New Features
- [x] Carbon Budget Monitor — real-time carbon gauge with presets (NZ Pathway, Green Star 6★, LEED, Net Zero)
- [x] Subcontractor Tender Engine — HTML tender packs with pre-filled quantities; .subprofile rate files; tender comparison tab
- [x] Construction Sequence Animator — in-browser 3D animation with play/pause/scrub timeline
- [x] Climate Scenario Modeller — IPCC 1.5°C / 2°C / 3°C operational carbon projections over 100-year life
- [x] DXF Exporter — floor plan and site plan export as DXF R2000 (no external library)
- [x] AI Assistant — optional module; activates with API key; supports Anthropic, OpenRouter, xAI/Grok

### AI Feature Modes (activate when API key set)
- [x] Brief Interpreter — paste development brief → AI suggests building parameters
- [x] Compliance Q&A — ask why a compliance check failed; AI explains and suggests fix
- [x] Report Narrative Writer — AI writes executive summary / section narratives for PDF reports
- [x] General Chat — freeform Q&A with building context injected as system prompt

### Optional Integration Stubs (scaffolded, no external deps required)
- [x] EPDIntegration.js — lookupMaterial() stub; connects to Environdec/AUSePD when API key set
- [x] LivePricingIntegration.js — getRates() stub; connects to Rawlinsons/Cordell when configured
- [x] PrimaveraExporter.js — exportXML() stub; P6 XML shell for future implementation
- [x] GISContextLoader.js — loadSiteContext() stub; GeoJSON tile API when configured

### Standard Gap Completions
- [x] Reinforcement bar schedules — generateRebarSchedule() in StructuralEngine; output in STRUCTURAL trade pack
- [x] Artificial lighting design — ArtificialLightingDesign.js; lux levels, fixture counts, W/m² power density
- [x] Specification writing — SpecificationWriter.js; NatSpec-style clause text per trade
- [x] NCC/building permit document package — BuildingConsentPackGenerator.js

---

## 📊 PROJECT METRICS
- ✅ Completed modules: 40+
- ✅ All 14 priority improvements completed
- ✅ New features: 6 core + 4 AI modes + 4 stubs + 4 gap completions — all implemented and wired into the CLI (web GUI not browser-tested)
- Total system size: ~10,000 LOC
---

## 🖥️ WEB GUI FIXES & POLISH (in progress)

### Bugs
- [x] Dialog/modal text hugs window edges — unlayered `* { padding:0 }` in `public/styles.css` overrides Tailwind utilities; move reset into `@layer base`
- [x] Input boxes need clearer styling — yellow background + visible border via `.param-input` (currently only defined in commented-out CSS)
- [x] Site Works tab error "Cannot read properties of undefined (reading 'toLocaleString')" — `SITEWORKS` not a valid BOQ trade code; client doesn't check `response.ok`
- [x] Sidebar trade codes wrong: `SITEESTABLISH` → `SITEESTABLISHMENT`; Commissioning sends `STRUCTURAL`; Professional Services sends `FACADE`
- [x] Add `SITEWORKS` trade mapping to `MaterialsRegistry.generateTradeSpecificBOQ` (earthworks + siteestablishment) and `BOQ_TRADE_CODES`
- [x] Save Version doesn't say where it saved — replace `prompt()` with modal; confirm "saved to this browser (localStorage)"; add export `.json` (import also done)
- [x] Add test: every sidebar trade button returns `success:true` from `/api/v1/generate-trade-report`

### UI Modernisation
- [x] Collapsible (accordion) left-sidebar sections; open state remembered in localStorage
- [x] Collapsible right-panel trade lists (Trade Work Packs and Tender Packs)
- [x] Header cleanup — primary actions visible, secondary actions in a "More" menu
- [x] Emoji icons kept by decision (SVG icons deferred)
- [x] Design tokens applied to trade-pack buttons, tender buttons, version cards, sidebar sections and dialogs (`trade-btn`, `card`, `.modal-*`)
- [x] Shared control tokens: focus ring, transitions and corner radius on all buttons and inputs
- [ ] Type scale tokens (text sizes are still Tailwind classes per element)
- [x] Tooltips (`data-tip`) on parameters and header buttons, plus "?" help icons beside parameter labels
- [x] Tooltips for the carbon presets, amenity settings and GIS controls (rendering options use their label tips)
- [x] Help modal — quick start, glossary, keyboard shortcuts
- [x] First-run guided tour (4 steps), dismissable and remembered; restart from Help
- [x] Toast notifications: errors from every status message show as toasts (`setStatus()`); save and import show success toasts; other success messages stay in the status bar
- [x] Loading spinners on trade reports (button shows a spinner and is disabled while loading)
- [x] Shared dialog behaviour (Esc, backdrop click, Tab focus trap, initial focus) used by all dialogs: `openModal()` for Save, Help and the tour; `mountDialog()` for Floor Layouts, Trade Pack, From a Brief and AI Settings
- [x] Ctrl+S to save a version
- [x] Inline validation for building parameters (out-of-range values are flagged red and not applied)
- [x] Validation for the carbon budget (must be a positive number) and GIS address (required)
- [x] Responsive sidebars: below 900px the sidebars stack above and below the 3D view
- [x] Unit labels: dimension inputs show (m), carbon budget shows tCO₂e
- [x] Dark mode not planned (decision)
