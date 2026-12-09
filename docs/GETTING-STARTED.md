# Getting started

Pick the section for your role. Each one is a few steps and shows where to find
the result. The 5-minute walkthrough comes first, since it applies to everyone.

## 5-minute walkthrough

Requires Node.js 22 or newer (the version CI tests).

```bash
npm install
npm start -- --params examples/auckland-midrise-12-storey.json
```

The report prints to the console, and the documents are written to
`./output`. Sample copies of those documents for each starter design are already
in [`examples/output/`](../examples/output/), so you can open them without running
anything.

Now the web interface:

```bash
npm run web
```

Open http://localhost:3737 and do the following:

1. Click **Load Preset Building** and pick a building.
2. Change **storeys**, then click **Update Building Model**. The height, floor
   area, mass and cost update.
3. Pick a carbon preset such as **NZ 1.5°C**. The budget bar shows whether the
   embodied carbon is within it.
4. In the **Exports** tab, click a trade (for example *Structural Concrete*). The
   quantities for that trade appear in a popup.

You have now generated a model, changed it, and checked two downstream results.
Everything else builds on the same steps.

---

## Developer

- **Entry points.** `npm start` runs the report (`src/cli.js`). The library is
  `createSkyscraper()` in `src/index.js`, which builds and wires the design with
  no console output or file writes, so it is safe to import from your own code.
- **Parameters.** Names and valid ranges are in `VALIDATION_RULES` in
  `src/core/BuildingModel.js`. Out-of-range values are clamped and reported as
  warnings; non-numeric values are rejected by the REST API with HTTP 400.
- **REST API.** Endpoints live under `/api/v1/`. The full list is in the
  [README](../README.md#rest-api).
- **Tests.** `npm test` for unit tests, `npm run test:e2e` for the browser smoke
  test. CI runs both (see `.github/workflows/ci.yml`).
- **Architecture.** Read the *Architecture* section of [CLAUDE.md](../CLAUDE.md)
  before adding a module. Modules attach to the building in a fixed order.

## Quantity surveyor

- **Bill of quantities.** `BillOfQuantities.xlsx` in the output folder lists every
  material line with quantity, unit rate, cost and embodied carbon.
- **Trade quantities.** In the web interface, the Exports tab gives quantities for
  each trade. Pricing follows the region you choose (`--region` on the CLI, or the
  region setting in the GUI).
- **Cost estimate.** The CLI prints the cost estimate and the benchmark rating.
  Change the storeys or the region and re-run to compare options.
- **Assumptions to check.** Rates are reference rates, not live pricing. The live
  pricing integration is a stub (see the README's *Optional Integrations* section).

## Subcontractor

You do not need to run this tool. The head contractor usually sends you a tender
pack, which is a single HTML file.

1. Open the tender HTML in a browser. Quantities are filled in and the rates are
   yours to enter.
2. Save your rates as a `.subprofile` file, so next time you can load them with
   **Load Profile** instead of re-typing.
3. Click **Export Tender Return** and send the `.tenderreturn` file back.

A sample tender pack and a blank rate profile for every trade are in
[`examples/subcontractor/`](../examples/subcontractor/README.md), so you can try the
process without a real tender.

The full flow, including how the head contractor compares returns, is in the
README's [Subcontractor Tender Workflow](../README.md#subcontractor-tender-workflow).

## Consent officer or planner

- **Document set.** The CLI builds a draft building consent pack, which lists the
  documents required and the open items. Open items are the things the design
  team still has to resolve before lodging.
- **Compliance checks.** The CLI prints the code compliance score, the list of
  violations and the warnings, and the accessibility audit for the regional
  standard. The accessibility audit uses NZS 4121 criteria outside NZ and says so
  in the report.
- **Limits.** This is an aid to the design team, not a certification. The checks
  are only as complete as the rules implemented in the compliance modules.
