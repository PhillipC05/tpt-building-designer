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
- [x] IFC Export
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
- [ ] Intermittent Vitest "reading 'config'" failure: root cause not identified. Seen five times (the fifth during a run right after file edits). Not reproduced in 17 runs, including back-to-back e2e then unit runs. No project code reads a `.config` property, so it comes from inside Vitest/Vite. Next step if it recurs: keep the full output and clear node_modules/.vite
- [x] `RESTApiInterface` was attached as `skyscraper.api` but no HTTP route or test used it: removed the attachment and the module (recoverable from git history)

## 🛠 PLATFORM REVIEW — FOUND IN BCF WORK

- [x] BCF "export" was JSON saved with a `.bcf` extension, not a zip with XML. Replaced with real BCF 2.1 output. Nothing in the CLI, GUI or server called it, so no caller changed

## 💡 FEATURE IDEAS — STATUS

- [x] Consent-aware massing from user-supplied data: GeoJSON height limits and parcel setbacks (src/modules/SiteDataImporter.js). Footprint is checked against the parcel bounding box, assuming a centred, rectangular parcel. Sample: tests/fixtures/site-data-sample.geojson
- [x] Built-in default assumptions for site data: no height limit, setbacks 8 m front / 5 m sides / 6 m rear (the CodeComplianceChecker defaults), parcel size unknown. Editable in the GUI; every check result says which values were assumed. These are NOT district-plan values
- [ ] Verify the hazard factors against NZS 1170.5 and NZS 1170.2 (needs the standards; the national 0.4 / 1.2 values are not zone values)
- [x] Test the site file importer on a real district-plan export: Auckland Height Variation Control layer for Takapuna (tests/fixtures/aup-height-takapuna.geojson, 5 features, converted with tools/site-data/esri-height-to-site-data.mjs). Found: features are MultiPolygon, heights are coded labels, and the importer needed changes for both. Rule J 4.2: a mapped height overrides the zone height, and the zone height is not in this layer. Source: services1.arcgis.com Height_Variation_Control (Auckland Council, CC BY 3.0 NZ per its metadata; verify)
- [x] Check the footprint against the real parcel outline: the footprint must stay inside the parcel polygon with the setback clear of every boundary (src/modules/SiteDataImporter.js footprintFit). Uses LINZ parcels (tests/fixtures/linz-parcels-takapuna.geojson). Setbacks are applied uniformly (largest of front, side, rear) because the frontage is not in the data
- [ ] Footprint placement: the footprint is centred on the parcel centroid, which can sit close to the boundary on irregular parcels (Lot 41 DP 6879: 1.2 m). Let the user set the footprint position, or search for the best placement
- [ ] Confirm the LINZ parcel licence (fixture attribution assumes CC BY 4.0) before shipping the fixture
- [ ] Zone heights: sites with no height overlay need the base zone height (Unitary Plan Base Zone layer) before a height check means anything. Without it the check says the zone height is not in the data
- [ ] Other overlays that limit height (viewshafts, airport approach paths, precincts, transmission corridors) are not in the site data yet. Plan rule J 4.2 lists them; the source text is the Proposed Plan (notified 30 Sept 2013), so check the operative plan wording before relying on it
- [ ] Add the site check to the CLI report
- [x] Site-specific wind and seismic from user-supplied hazard zones: the file's factors are used by StructuralEngine when a site is set, falling back to regional defaults. The factors are NOT checked against NZS 1170.2 / 1170.5 (the file is trusted)
- [x] Tool-using AI assistant (Anthropic): `get_building_summary` and `set_parameter` tools; out-of-range values rejected, not clamped; GUI refreshes after changes. Unit-tested with a scripted provider; NOT tested against the live API (no key here)
- [x] BCF 2.1 import and export: real `.bcf` zip archives with XML topics and comments (src/core/BcfArchive.js, BcfMarkup.js), verified with Python zipfile and xml.etree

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
