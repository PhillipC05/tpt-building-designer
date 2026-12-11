# TPT Building Designer - Master Task List

Last Updated: 22/05/2026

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

## 🟡 IN PROGRESS — NEW FEATURES

### Core New Features
- [ ] Carbon Budget Monitor — real-time carbon gauge with presets (NZ Pathway, Green Star 6★, LEED, Net Zero)
- [ ] Subcontractor Tender Engine — HTML tender packs with pre-filled quantities; .subprofile rate files; tender comparison tab
- [ ] Construction Sequence Animator — in-browser 3D animation with play/pause/scrub timeline
- [ ] Climate Scenario Modeller — IPCC 1.5°C / 2°C / 3°C operational carbon projections over 100-year life
- [ ] DXF Exporter — floor plan and site plan export as DXF R2000 (no external library)
- [ ] AI Assistant — optional module; activates with API key; supports Anthropic, OpenRouter, xAI/Grok

### AI Feature Modes (activate when API key set)
- [ ] Brief Interpreter — paste development brief → AI suggests building parameters
- [ ] Compliance Q&A — ask why a compliance check failed; AI explains and suggests fix
- [ ] Report Narrative Writer — AI writes executive summary / section narratives for PDF reports
- [ ] General Chat — freeform Q&A with building context injected as system prompt

### Optional Integration Stubs (scaffolded, no external deps required)
- [ ] EPDIntegration.js — lookupMaterial() stub; connects to Environdec/AUSePD when API key set
- [ ] LivePricingIntegration.js — getRates() stub; connects to Rawlinsons/Cordell when configured
- [ ] PrimaveraExporter.js — exportXML() stub; P6 XML shell for future implementation
- [ ] GISContextLoader.js — loadSiteContext() stub; GeoJSON tile API when configured

### Standard Gap Completions
- [ ] Reinforcement bar schedules — generateRebarSchedule() in StructuralEngine; output in STRUCTURAL trade pack
- [ ] Artificial lighting design — ArtificialLightingDesign.js; lux levels, fixture counts, W/m² power density
- [ ] Specification writing — SpecificationWriter.js; NatSpec-style clause text per trade
- [ ] NCC/building permit document package — BuildingConsentPackGenerator.js

---

## 📊 PROJECT METRICS
- ✅ Completed modules: 40+
- ✅ All 14 priority improvements completed
- 🟡 New features in progress: 6 core + 4 AI modes + 4 stubs + 4 gap completions
- Total system size: ~10,000 LOC