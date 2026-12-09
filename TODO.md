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

## 🧪 PLATFORM REVIEW — AUTOMATION & USABILITY

- [x] CI workflow (GitHub Actions) — .github/workflows/ci.yml: tests + CLI smoke run + API smoke test
- [x] Browser smoke test (Playwright): load GUI, generate, export
- [ ] Request schema validation for REST API (e.g. zod)
- [x] CLI arguments: --params, --storeys, --width, --depth, --region, --out, --no-reports
- [ ] Golden-file regression checks on BOQ totals, cost and carbon using `RegressionTestingBenchmark`
- [ ] Add ESLint + pre-commit hook
- [x] Removed unused `tailwind.config.js` (Tailwind v4 ignores it; built CSS verified identical)

## 🚀 PLATFORM REVIEW — ADOPTION (EXAMPLES & TEMPLATES)

- [x] `examples/` parameter files (4 starter designs, see examples/README.md)
- [x] Committed sample outputs (`examples/output/`) — PDFs, BOQ, tender pack viewable without installing
- [x] Role-based "start here" guides: developer, quantity surveyor, subcontractor, consent officer
- [x] Subcontractor starter kit: sample tender pack + blank .subprofile per trade (examples/subcontractor/)
- [x] 5-minute first-tower walkthrough in README with screenshot/GIF
- [ ] "From a brief" onboarding wizard in GUI: `AIAssistant.interpretBrief` → generate

## 💡 PLATFORM REVIEW — FEATURE IDEAS

- [ ] Shareable design links — encode parameters in URL hash (no backend)
- [ ] Consent-aware massing — use `GISContextLoader` to pull height limits/setbacks and flag breaches live
- [ ] Site-specific wind and seismic inputs derived from lat/lng
- [ ] Live option comparison — Pareto chart (cost / carbon / lettable area) on `DesignOptionComparator`
- [ ] Tool-using AI assistant — chat can apply parameter changes, not just answer questions
- [ ] BCF import — round-trip reviewer comments from BIM tools via `BCFExportEngine`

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