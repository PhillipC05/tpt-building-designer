# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start          # Run CLI — generates a full 60-storey Auckland tower and prints all reports
npm run web        # Start Express server on port 3737 (web GUI)
npm test           # Run Vitest unit tests
npm run test:watch # Watch mode for tests
npm run build:css  # Build Tailwind CSS (minified to public/dist/)
npm run watch:css  # Watch CSS changes
```

Run a single test by name:
```bash
npx vitest run --reporter=verbose -t "should calculate total height"
```

The server serves the web GUI at `http://localhost:3737`.

**Original API endpoints:** `POST /api/generate`, `POST /api/generate-trade-report`, `POST /api/generate-trade-work-pack`, `GET /api/trades`, `POST /api/export-trade-pdf`.

**New v1 API endpoints:** `POST /api/v1/generate-tender-html`, `POST /api/v1/parse-tender-return`, `POST /api/v1/carbon-budget`, `POST /api/v1/climate-scenarios`, `POST /api/v1/export-dxf` (body: `{ params, type: 'floor'|'site', level }`), `POST /api/v1/gis-context` (body: `{ lat, lng }` or `{ address }`).

---

## Architecture

### Single Source of Truth Pattern
`BuildingModel` (`src/core/BuildingModel.js`) is the central parametric object. **Every output is derived from it.** The constructor validates 15 parameters (with clamping), calls `calculateDerivedProperties()` immediately, and generates the floor stack. Calling `updateParameter()` or `updateParameters()` triggers `_cascade()` → `calculateDerivedProperties()` + `moduleManager.recalculateAll()`.

Do not call `calculateDerivedProperties()` manually — it is called automatically in the constructor and on every parameter update.

### Module Attachment Pattern (src/index.js)
Discipline modules are attached directly to the building instance as properties (`skyscraper.structural = new StructuralEngine(skyscraper)`). **Order matters**: tier-1 modules (structural, facade, mep, fire, compliance) are attached first, then tier-2 modules that depend on them (costEstimator, carbon, logistics, etc.), then the new tier-3 modules listed below. Modules receive `this.building` in their constructor and access derived properties and other modules through it.

When a module needs data from another module, it accesses it via `this.building.structural.getStructuralReport()` — not via a registry. Always guard with optional chaining (`?.`) since modules may not be attached in all execution contexts (e.g., `server.js` creates BuildingModel without any modules attached).

### ModuleManager (src/core/ModuleManager.js)
`BuildingModel` creates a `ModuleManager` instance automatically. Modules can be registered with it for automatic dependency-ordered cascade: `building.moduleManager.register(name, instance, dependencies[], options)`. Currently most modules are attached manually in `index.js` rather than registered with the manager. The manager silently catches per-module errors so one failing module doesn't break the cascade.

### Property Naming Conventions
BuildingModel exposes properties directly on the instance:
- `building.parameters.*` — validated input parameters (storeys, buildingWidth, buildingDepth, etc.)
- `building.grossFloorArea`, `building.netLettableArea`, `building.facadeArea`, `building.totalHeight`, `building.floorArea`, `building.perimeterLength` — derived properties
- `building.floors[]` — array of 61 floor objects (indices 0–60 for a 60-storey building): `{ level, elevation, type, amenityType, height }`
  - Floor types: `GROUND` (level 0), `MECHANICAL` (at mechanicalFloorInterval multiples, excluding the top floor), `ROOF` (top level = storeys), `TYPICAL`, `AMENITY`

There is **no** `building.floorCount`, `building.buildingWidth`, `building.buildingDepth`, `building.totalFloorArea`, or `building.siteArea` — use `building.parameters.storeys`, `building.parameters.buildingWidth`, `building.grossFloorArea`, and `building.floorArea * 4` respectively.

### MaterialsRegistry (src/core/MaterialsRegistry.js)
Singleton (`export default new MaterialsRegistry()`). `generateBOQ(building)` returns `{ lineItems[], summary{} }` where each item has a `category` string. `generateTradeSpecificBOQ(building, tradeCode)` filters by trade code — valid codes are `STRUCTURAL`, `STEEL`, `FACADE`, `MECHANICAL`, `ELECTRICAL`, `PLUMBING`, `FIRE`, `GROUNDWORKS`, `FINISHES`, etc.

### StandardsRegistry (src/core/StandardsRegistry.js)
Singleton for regional building codes. Call `setRegion('NZ')` before generating. Provides `getRegionalFactor(key)` for wind/seismic factors and `getComplianceMatrix()`.

### Output Generation
- `TradePackGenerator` (`src/output/TradePackGenerator.js`) — `generateAllPacks()` returns all 8 trade packs; `generatePack(tradeCode)` returns one. Also delegates `generateTenderHTML(tradeCode, projectMeta)` and `compareTenderReturns(returns[])` to `SubcontractorTenderEngine`.
- `ReportGenerator` (`src/output/ReportGenerator.js`) — `exportAllReports(building)` writes PDF/Excel files to `./output/`. Includes a `generateClimateScenariosReport()` section.

### Web Server vs CLI
`server.js` creates a fresh `BuildingModel` per HTTP request with no discipline modules attached — only `BuildingModel` core properties and `MaterialsRegistry`/`TradePackGenerator` are available. The CLI (`src/cli.js`, built on `createSkyscraper()` in `src/index.js`) attaches all ~60 modules and prints a full report. Modules that access `this.building.structural` etc. will return null/undefined in the server context.

### ES Modules
The entire project uses `"type": "module"` — all imports use ESM syntax. Some modules use `export default ClassName`, others use `export class ClassName`. Check the actual export before importing.

### Stub Modules
Several modules have placeholder implementations and produce no meaningful output but do not crash: `ThreeDViewer`, `FloorPlanGenerator`, `RenderingEngine`, `ConstructionProgrammeGanttGenerator`, `CodeComplianceReportGenerator`, `EmbodiedCarbonReportingDashboard`, `ElementQuantityTakeoff`, `MEPWiringVisualization`, `StructuralBendingMomentDiagrams`. `Building3DRenderer` requires a DOM and is intentionally commented out in `index.js`.

Optional integration stubs (log a console warning and return null when no API key is configured): `EPDIntegration`, `LivePricingIntegration`, `PrimaveraExporter`.

---

## New Modules (added 2026-05)

### CarbonBudgetMonitor (`src/modules/CarbonBudgetMonitor.js`)
Wraps `CarbonFootprintCalculator` output and compares actual embodied carbon against a user-set target.
- `static PRESETS` — `{ NZ_PATHWAY: 600, GREEN_STAR_6: 500, LEED_PLATINUM: 450, NET_ZERO: 0 }` (kgCO₂e/m²)
- `setBudget(tCO2e)` / `setBudgetFromPreset(key)` — set target
- `getStatus()` → `{ budget, actual, percentUsed, overBudget, status, biggestContributor, substitutionSuggestions[] }`
- Attached as `skyscraper.carbonBudget`; depends on `skyscraper.carbon`

### SubcontractorTenderEngine (`src/modules/SubcontractorTenderEngine.js`)
Generates self-contained HTML tender packages and compares returns.
- `generateTenderHTML(tradeCode, projectMeta)` → complete HTML string with embedded CSS/JS; quantities pre-filled from MaterialsRegistry; rates are editable
- HTML includes **Load Profile** (reads `.subprofile` JSON), **Save Profile** (exports `.subprofile`), **Export Tender Return** (exports `.tenderreturn`)
- `parseTenderReturn(jsonString)` → `{ trade, company, rates[], lineItems[], totalPrice }`
- `compareTenderReturns(returns[])` → matrix with lowest rate per line item flagged
- `.subprofile` format: `{ version, company, trade, contact, email, phone, rates: { item_code: rate } }` — portable across projects
- `.tenderreturn` format: `{ version, projectName, trade, company, submittedAt, lineItems[], totalPrice }`
- Attached as `skyscraper.tenderEngine`

### ConstructionSequenceAnimator (`src/modules/ConstructionSequenceAnimator.js`)
Drives `ThreeDViewer` with a week-by-week build timeline.
- `attach(threeDViewer)` — connects to viewer's `floorGroups`
- `generateTimeline()` → `[{ week, structureFloor, facadeFloor, floorStates[] }]`
- Floor states: `NOT_STARTED` (20% opacity, wireframe), `IN_PROGRESS` (amber emissive), `COMPLETE` (normal)
- Facade lags structure by `_facadeLagFloors = 8` floors
- `play()` / `pause()` / `reset()` / `setWeek(n)` / `onTick(cb)`
- Uses `obj.userData._origMaterial` to save/restore original materials (saved only once)
- Attached as `skyscraper.sequenceAnimator`

### ClimateScenarioModeller (`src/modules/ClimateScenarioModeller.js`)
100-year lifecycle carbon projection under IPCC scenarios.
- `static SCENARIOS` — keys `1.5C`, `2.0C`, `3.0C`; each has `coolingDemandMultiplier(year)` and `gridCarbonFactor(year, trajectory)` functions
- NZ grid base: 0.14 kgCO₂/kWh (85% renewable); optimistic trajectory reaches ~0 by year 9 (2035)
- `modelScenarios(designLifeYears = 100)` → full annual data
- `getReportTable()` → milestone rows at 2030, 2050, 2075, 2100, 2126
- Attached as `skyscraper.climateScenarios`

### DXFExporter (`src/modules/DXFExporter.js`)
Generates DXF R2000 (AC1015) files — plain text, no external library.
- `exportFloorPlan(level)` → DXF string; layers: STRUCTURE, CORE, COLUMNS, FACADE, DIMENSIONS, TEXT
- `exportSitePlan()` → DXF string (building footprint + setbacks)
- Entity helpers: `_lwpolyline(points, layer, closed)`, `_line(...)`, `_text(...)`, `_linearDim(...)`
- Units are metres (DXF code 4)
- Attached as `skyscraper.dxfExporter`

### AIAssistant (`src/modules/AIAssistant.js`)
Optional AI integration. Activates only when an API key is configured in browser localStorage.
- `static PROVIDERS` — `anthropic`, `openrouter`, `xai`; Anthropic uses `/v1/messages` + `x-api-key` + `anthropic-version` header; OpenRouter and xAI use OpenAI-compatible `/v1/chat/completions`
- **Security constraint**: API keys are stored in `localStorage` key `tpt_ai_config` only — they are NEVER sent to the TPT server
- `interpretBrief(text)` — suggests BuildingModel parameters from a project brief
- `askCompliance(question)` — answers compliance questions using the current report as context
- `writeReportNarrative(section)` — generates executive summary / section narrative for PDF export
- `chat(userMessage)` — freeform Q&A with building context injected as system message; maintains `_history[]` (last 10 turns)
- `testConnection(provider)` — sends a minimal "Reply with: connected" message to verify the key works
- Attached as `skyscraper.aiAssistant`; no-op when no key is configured

### GISContextLoader (`src/modules/GISContextLoader.js`)
Full OpenStreetMap site context — no API key required.
- `loadSiteContext(addressOrPlaceName)` → geocodes via Nominatim then loads context
- `loadSiteContextByCoords(lat, lng)` → queries Nominatim + Overpass API in parallel
- `_geocode(query)` — Nominatim `/search`; requires `User-Agent: TPT-Building-Designer/1.0` header (Nominatim ToS)
- Returns `{ coordinates, displayName, nearbyBuildings[], nearbyAmenities[], streets[], summary{} }`
- `summary` includes `tallestNearbyBuilding: { name, estimatedHeight, levels }`, dominant building use, street count
- Attached as `skyscraper.gisContext`

### Optional Stubs
- `EPDIntegration` (`src/modules/EPDIntegration.js`) — `lookupMaterial(name, region)` returns null; logs warning. Attached as `skyscraper.epdIntegration`.
- `LivePricingIntegration` (`src/modules/LivePricingIntegration.js`) — `getRates(region, trade)` returns null; 24 hr cache scaffolded. Attached as `skyscraper.livePricing`.
- `PrimaveraExporter` (`src/modules/PrimaveraExporter.js`) — `exportXML(programme)` returns valid P6 XML shell with activities derived from trade offsets. Attached as `skyscraper.primaveraExporter`.
