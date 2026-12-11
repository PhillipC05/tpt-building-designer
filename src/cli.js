/**
 * TPT Skyscraper Designer - command-line report
 *
 *   npm start                                  reference 60-storey Auckland tower
 *   npm start -- --params examples/x.json      design from a parameter file
 *   npm start -- --storeys 30 --region AU --out ./out
 *
 * Builds the design via createSkyscraper() in src/index.js, prints every
 * discipline report to the console and exports the document set.
 */

import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync, watch } from 'fs';
import { spawn } from 'node:child_process';
import { join } from 'path';
import { parseArgs } from 'node:util';
import { resolve as resolveRegion, list as listRegions } from './regions/index.js';
import standardsRegistry from './core/StandardsRegistry.js';
import materialsRegistry from './core/MaterialsRegistry.js';
import { TradePackGenerator } from './output/TradePackGenerator.js';
import { ReportGenerator } from './output/ReportGenerator.js';
import { createSkyscraper } from './index.js';
import { sweepStoreys } from './core/StoreySweep.js';

const HELP = `TPT Skyscraper Designer - command-line report

Usage: npm start -- [options]

Options:
  --params <file>   JSON file of building parameters (see examples/)
  --storeys <n>     number of storeys (overrides --params)
  --width <m>       building width in metres (overrides --params)
  --depth <m>       building depth in metres (overrides --params)
  --region <code>   standards and pricing region (default NZ, or the "region" key in --params);
                    run --list-regions for the codes
  --list-regions    print every region code and name, then exit
  --list-examples   print the starter designs in examples/ and examples/templates/, then exit
  --init <name>     write a typology template (see --list-examples) to <name>.json in the current folder
  --format json     print a machine-readable summary to stdout instead of the report (no document export)
  --batch <dir>     summarise every parameter file in <dir> to JSON in --out (default ./output), with a manifest.json
  --watch           with --params: run again each time the parameter file is saved (Ctrl+C to stop)
  --out <dir>       folder for exported documents (default ./output)
  --formats <list>  documents to write, comma separated: pdf, xlsx, ifc, dxf (default all)
  --no-reports      print the report only; skip document export
  --sweep <a:b:c>   compare storey counts a to b in steps of c (cost and carbon per m², lettable area)
  --site-data <file> GeoJSON site file (height limits, parcels, hazard zones); see docs/site-data.md
  --site=<lat,lng>  check the building against the site data at this location (use = for negative latitudes)
  --placement <mode> footprint position on the parcel: best (default), centre or offset
  --offset <e,n>    with --placement offset: east,north distance from the parcel centroid, metres
  -h, --help        show this help`;

let args;
try {
  ({ values: args } = parseArgs({
    options: {
      params: { type: 'string' },
      storeys: { type: 'string' },
      width: { type: 'string' },
      depth: { type: 'string' },
      region: { type: 'string' },
      out: { type: 'string', default: './output' },
      sweep: { type: 'string' },
      'site-data': { type: 'string' },
      site: { type: 'string' },
      placement: { type: 'string' },
      offset: { type: 'string' },
      'no-reports': { type: 'boolean', default: false },
      'list-regions': { type: 'boolean', default: false },
      'list-examples': { type: 'boolean', default: false },
      init: { type: 'string' },
      format: { type: 'string' },
      batch: { type: 'string' },
      formats: { type: 'string' },
      watch: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  }));
} catch (err) {
  console.error(`${err.message}\n\n${HELP}`);
  process.exit(1);
}

if (args.help) {
  console.log(HELP);
  process.exit(0);
}

// --watch: run this same command in a child process now, and again after each save of --params.
// The child is restarted rather than reused, so no state carries over between runs.
if (args.watch) {
  if (!args.params) {
    console.error('--watch needs --params <file> to watch');
    process.exit(1);
  }
  const childArgs = process.argv.slice(1).filter(a => a !== '--watch');
  const start = () => {
    console.log(`\n[watch] ${new Date().toLocaleTimeString()} running ${args.params}`);
    return spawn(process.execPath, childArgs, { stdio: 'inherit' });
  };
  let child = start();
  let timer = null;
  const watcher = watch(args.params, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill();
      child = start();
    }, 300); // editors often write a file in two steps
  });
  watcher.on('error', err => console.error(`[watch] ${err.message}`));
  process.on('SIGINT', () => {
    watcher.close();
    if (child.exitCode === null && child.signalCode === null) child.kill();
    process.exit(0);
  });
  // Keep the process alive while the watcher and child run
  await new Promise(() => {});
}

if (args['list-regions']) {
  for (const { code, name, continent } of listRegions()) {
    console.log(`${code.padEnd(5)} ${name} (${continent})`);
  }
  process.exit(0);
}

if (args['list-examples']) {
  const folders = [['examples', 'starter designs'], [join('examples', 'templates'), 'typology templates']];
  for (const [folder, label] of folders) {
    if (!existsSync(folder)) continue;
    console.log(`${label} (${folder}):`);
    for (const file of readdirSync(folder).filter(f => f.endsWith('.json') && f !== 'index.json').sort()) {
      const p = JSON.parse(readFileSync(join(folder, file), 'utf8'));
      console.log(`  ${join(folder, file).padEnd(52)} ${String(p.storeys ?? '?').padStart(3)} storeys  ${p.region ?? 'NZ'}`);
    }
    console.log('');
  }
  console.log('Use one with: npm start -- --params <path>');
  process.exit(0);
}

if (args.init !== undefined) {
  // Accept "office-mid-rise-8-storey" or the file name with .json
  const name = args.init.replace(/\.json$/i, '');
  const source = [join('examples', 'templates', `${name}.json`), join('examples', `${name}.json`)].find(p => existsSync(p));
  if (!source) {
    console.error(`No example called "${args.init}". Run --list-examples to see the names.`);
    process.exit(1);
  }
  const target = `${name}.json`;
  if (existsSync(target)) {
    console.error(`${target} already exists here. Move it or choose another folder, then run again.`);
    process.exit(1);
  }
  writeFileSync(target, readFileSync(source, 'utf8'));
  console.log(`Wrote ${target} from ${source}. Run it with: npm start -- --params ${target}`);
  process.exit(0);
}

if (args.format !== undefined && args.format !== 'json') {
  console.error(`--format must be "json", got "${args.format}"`);
  process.exit(1);
}

// Which documents to write. pdf and xlsx come from ReportGenerator; ifc and dxf from their exporters.
const ALL_FORMATS = ['pdf', 'xlsx', 'ifc', 'dxf'];
const formats = args.formats === undefined
  ? ALL_FORMATS
  : args.formats.split(',').map(f => f.trim().toLowerCase()).filter(Boolean);
const unknownFormat = formats.find(f => !ALL_FORMATS.includes(f));
if (unknownFormat) {
  console.error(`--formats: unknown format "${unknownFormat}" (use pdf, xlsx, ifc, dxf)`);
  process.exit(1);
}

// Machine-readable summary of one design: geometry, parameters and the BOQ totals
function summaryFor(building, region) {
  const boq = materialsRegistry.generateBOQ(building).summary;
  return {
    region,
    parameters: building.parameters,
    totalHeight: building.totalHeight,
    grossFloorArea: building.grossFloorArea,
    netLettableArea: building.netLettableArea,
    boq: {
      subtotal: boq.subtotal,
      totalCost: boq.totalCost,
      costPerM2: boq.costPerM2,
      totalWeight: boq.totalWeight,
      totalCarbon: boq.totalCarbon,
      projectDurationWeeks: boq.projectDurationWeeks
    }
  };
}

// Summarise every parameter file in a folder, one JSON file per design plus a manifest
function runBatch(dir, outDir) {
  if (!existsSync(dir)) {
    console.error(`--batch folder not found: ${dir}`);
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  const files = readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json').sort();
  const manifest = [];
  let failures = 0;
  for (const file of files) {
    const name = file.replace(/\.json$/, '');
    const output = `${name}.summary.json`;
    try {
      const { region: fileRegion, ...params } = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      const region = fileRegion ?? 'NZ';
      const building = createSkyscraper({ parameters: params, region });
      materialsRegistry.setRegion(region);
      const summary = summaryFor(building, region);
      writeFileSync(join(outDir, output), JSON.stringify(summary, null, 2));
      manifest.push({ file, status: 'ok', output, totalCost: summary.boq.totalCost });
      console.log(`ok      ${file} -> ${join(outDir, output)}`);
    } catch (err) {
      failures++;
      manifest.push({ file, status: 'failed', error: err.message });
      console.error(`failed  ${file}: ${err.message}`);
    }
  }
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), files: manifest }, null, 2));
  console.log(`${files.length - failures} of ${files.length} designs written to ${outDir} (manifest.json lists them)`);
  process.exit(failures ? 1 : 0);
}

if (args.batch !== undefined) runBatch(args.batch, args.out);

// Parameter file first, then individual flags on top of it
let fileParams = {};
let fileRegion;
if (args.params) {
  try {
    ({ region: fileRegion, ...fileParams } = JSON.parse(readFileSync(args.params, 'utf8')));
  } catch (err) {
    console.error(`Could not read --params ${args.params}: ${err.message}`);
    process.exit(1);
  }
}

const flagParams = {};
for (const [flag, key] of [['storeys', 'storeys'], ['width', 'buildingWidth'], ['depth', 'buildingDepth']]) {
  if (args[flag] === undefined) continue;
  const value = Number(args[flag]);
  if (Number.isNaN(value)) {
    console.error(`--${flag} must be a number, got "${args[flag]}"`);
    process.exit(1);
  }
  flagParams[key] = value;
}

const region = args.region ?? fileRegion ?? 'NZ';
let skyscraper;
try {
  skyscraper = createSkyscraper({ parameters: { ...fileParams, ...flagParams }, region });
} catch (err) {
  console.error(`Could not build the design: ${err.message}`);
  process.exit(1);
}
materialsRegistry.setRegion(region);

if (args.sweep !== undefined) {
  printStoreySweep(args.sweep, { parameters: { ...fileParams, ...flagParams }, region });
  process.exit(0);
}

if (args.format === 'json') {
  console.log(JSON.stringify(summaryFor(skyscraper, region), null, 2));
  process.exit(0);
}

function printSiteCheck() {
  console.log('\n📍 SITE CHECK (user-supplied site data):');
  console.log('═══════════════════════════════════════════════════════════');
  const imp = skyscraper.siteData;
  if (args['site-data'] !== undefined) {
    try {
      const s = imp.load(readFileSync(args['site-data'], 'utf8'), args['site-data']);
      console.log(` Loaded ${args['site-data']}: ${s.heightLimits} height limit(s), ${s.parcels} parcel(s), ${s.hazardZones} hazard zone(s)`);
    } catch (err) {
      console.log(` Could not load site data: ${err.message}`);
      process.exitCode = 1;
      return;
    }
  }
  if (args.site === undefined) {
    console.log(' No site location: pass --site <lat,lng> to check the building against the data.');
    return;
  }
  const [lat, lng] = args.site.split(',').map(Number);
  try {
    if (args.placement !== undefined || args.offset !== undefined) {
      const mode = args.placement ?? 'offset';
      const [eastM, northM] = args.offset !== undefined ? args.offset.split(',').map(Number) : [0, 0];
      imp.setPlacement({ mode, eastM, northM });
    }
    imp.setSite(lat, lng);
    const r = imp.checkMassing();
    console.log(` Location: ${lat}, ${lng} (${imp.region} assumptions)`);
    console.log(` Status:   ${r.status === 'breach' ? 'BREACHES the site limits' : 'within the site limits'}`);
    for (const issue of r.issues) console.log(`   - ${issue}`);
    for (const note of r.notes) console.log(`   note: ${note}`);
    if (r.assumed.length) console.log(` Assumed (no site file value): ${r.assumed.join(', ')}`);
  } catch (err) {
    console.log(` Site check not run: ${err.message}`);
    process.exitCode = 1;
  }
}

function printStoreySweep(spec, { parameters, region }) {
  const match = /^(\d+):(\d+):(\d+)$/.exec(spec);
  if (!match) {
    console.error(`--sweep must look like from:to:step, for example 20:60:5 (got "${spec}")`);
    process.exit(1);
  }
  const [from, to, step] = match.slice(1).map(Number);

  let rows;
  try {
    rows = sweepStoreys({ from, to, step, parameters, region });
  } catch (err) {
    console.error(`Sweep failed: ${err.message}`);
    process.exit(1);
  }

  console.log('\n📈 STOREY SWEEP: cost and embodied carbon per m², against lettable area');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(' Storeys   Height(m)   Lettable(m²)   Cost($/m²)   kgCO₂e/m²   Front');
  for (const r of rows) {
    console.log(
      ` ${String(r.storeys).padStart(7)}   ${r.height.toFixed(1).padStart(9)}   ` +
      `${String(r.lettableArea).padStart(12)}   ${Math.round(r.costPerM2).toString().padStart(10)}   ` +
      `${r.carbonPerM2.toFixed(1).padStart(10)}   ${r.onFront ? '★' : ''}`
    );
  }
  console.log('\n★ = Pareto-optimal: no other storey count has lower cost per m², lower carbon per m²');
  console.log('    and more lettable area at the same time. Totals always rise with storeys, so the');
  console.log('    front uses intensities. The spread between designs is small, so read it as a guide.');
}

console.log('╔══════════════════════════════════════════════════════════╗');
console.log('║                TPT SKYSCRAPER DESIGNER                  ║');
console.log('╚══════════════════════════════════════════════════════════╝');
console.log(`🌍 Compliance Standard set to: ${standardsRegistry.standards[standardsRegistry.currentRegion].name}`);
if (standardsRegistry.getDataBasis() === 'generic') {
  console.log('⚠️  Loads or hazard values for this region are generic placeholders (no region data yet).');
} else if (resolveRegion(standardsRegistry.currentRegion).standards.status === 'indicative') {
  console.log('ℹ️  Region data is indicative: it has not been verified against the standards.');
}
for (const warning of skyscraper.getValidationWarnings()) {
  console.log(`⚠️  ${warning}`);
}

console.log('\n✅ Building Model Generated Successfully');
console.log('═══════════════════════════════════════════════════════════');
console.log(` Building ID:      ${skyscraper.id}`);
console.log(` Total Height:     ${skyscraper.totalHeight.toFixed(1)}m`);
console.log(` Storeys:          ${skyscraper.parameters.storeys}`);
console.log(` Gross Floor Area: ${(skyscraper.grossFloorArea / 1000).toFixed(1)} 000 m²`);
console.log(` Lettable Area:    ${(skyscraper.netLettableArea / 1000).toFixed(1)} 000 m²`);
console.log(` Facade Area:      ${(skyscraper.facadeArea / 1000).toFixed(1)} 000 m²`);
console.log(` Total Mass:       ${(skyscraper.totalWeight / 1000000).toFixed(1)} million kg`);
console.log(` Mechanical Floors:${skyscraper.floors.filter(f => f.type === 'MECHANICAL').length}`);
console.log('═══════════════════════════════════════════════════════════');

console.log('\n📋 Building Floor Stack:');
console.log(' Level  Type        Elevation   Height');
console.log('────────────────────────────────────────');
skyscraper.floors.slice(0, 10).forEach(floor => {
    console.log(` ${floor.level.toString().padStart(4)}   ${floor.type.padEnd(10)}  ${floor.elevation.toFixed(1).padStart(6)}m  ${floor.height.toFixed(1)}m`);
});
console.log(' ...');

console.log('\n⚡ System Ready: Change any parameter and all calculations automatically cascade');

// Generate Trade Packs - RUN AFTER ALL ENGINE CALCULATIONS ARE COMPLETED
console.log('\n📦 GENERATING TRADE WORK PACKS:');
console.log('═══════════════════════════════════════════════════════════');

const tradeGenerator = new TradePackGenerator(skyscraper);
const allPacks = tradeGenerator.generateAllPacks();

Object.entries(allPacks).forEach(([_code, pack]) => {
    console.log(` ✅ ${pack.name.padEnd(25)} | ${Object.keys(pack.quantities).length} quantities | ${pack.floorBreakdown.length} floors`);
});

// Demo Facade pack details
const facadePack = allPacks.FACADE;
console.log('\n🏢 FACADE TRADE PACK PREVIEW:');
console.log('═══════════════════════════════════════════════════════════');
console.log(` Total Panels:     ${facadePack.quantities.totalPanels}`);
console.log(` Vision Glass:     ${facadePack.quantities.visionPanels}`);
console.log(` Spandrel Panels:  ${facadePack.quantities.spandrelPanels}`);
console.log(` Sealant Length:   ${facadePack.quantities.sealantLength}m`);
console.log(` Programme Start:  Week ${facadePack.floorBreakdown[1].startWeek}`);


console.log('\n🏗️  STRUCTURAL ENGINEERING REPORT:');
console.log('═══════════════════════════════════════════════════════════');
const structural = skyscraper.structural.getStructuralReport();
console.log(` Core Width:         ${structural.core.width.toFixed(1)}m`);
console.log(` Total Concrete:     ${structural.materials.totalConcrete} m³`);
console.log(` Total Steel:        ${structural.materials.totalReinforcement} tonnes`);
console.log(` Wind Base Shear:    ${structural.wind.baseShear} kN`);
console.log(` Seismic Period:     ${structural.seismic.fundamentalPeriod}s`);

console.log('\n🏢 FACADE DESIGN REPORT:');
console.log('═══════════════════════════════════════════════════════════');
const facade = skyscraper.facade.getFacadeReport();
console.log(` Grid Module:        ${facade.grid.moduleWidth}m x ${facade.grid.moduleHeight}m`);
console.log(` Total Panels:       ${facade.grid.totalPanels}`);
console.log(` Glass Area:         ${(facade.quantities.glassArea / 1000).toFixed(1)} 000 m²`);
console.log(` U-Value:            ${facade.panels.visionGlass.uValue} W/m²K`);
console.log(` Design Life:        ${facade.performance.designLife} years`);

console.log('\n🔧 MAINTENANCE & LIFECYCLE PLAN:');
console.log('═══════════════════════════════════════════════════════════');
const maintenance = skyscraper.maintenance.getMaintenanceReport();
console.log(` Building Design Life: ${maintenance.lifecycle.designLife} years`);
console.log(` Annual Maintenance:  $${(maintenance.lifecycle.annualMaintenanceCost / 1000000).toFixed(1)}M`);
console.log(` Whole of Life Cost:  $${(maintenance.lifecycle.wholeOfLifeCost / 1000000000).toFixed(2)}B`);
console.log(` Assets Registered:   ${Object.keys(maintenance.assets).length} systems`);

// Compliance Report
console.log('\n📜 REGIONAL COMPLIANCE MATRIX:');
console.log('═══════════════════════════════════════════════════════════');
const compliance = standardsRegistry.getComplianceMatrix();
Object.entries(compliance.standards).forEach(([type, code]) => {
    console.log(` ✅ ${type.padEnd(15)} | ${code}`);
});

// Bill Of Quantities
console.log('\n💰 BILL OF QUANTITIES SUMMARY:');
console.log('═══════════════════════════════════════════════════════════');
const boq = materialsRegistry.generateBOQ(skyscraper);
console.log(` Total Project Cost:    $${(boq.summary.totalCost / 1000000).toFixed(2)} Million`);
console.log(` Cost per m² GFA:       $${boq.summary.costPerM2.toFixed(0)} / m²`);
console.log(` Total Material Weight: ${(boq.summary.totalWeight / 1000).toFixed(1)} Tonnes`);
console.log(` Embodied Carbon:       ${(boq.summary.totalCarbon / 1000).toFixed(1)} Tonnes CO2e`);

console.log(`\n 📋 BOQ Line Items: ${boq.lineItems.length} standard materials`);

// MEP Services Report
console.log('\n⚙️  MEP SERVICES REPORT:');
console.log('═══════════════════════════════════════════════════════════');
const mep = skyscraper.mep.getMEPReport();
console.log(` Total Cooling:      ${(mep.mechanical.chillers.totalCapacity / 1000).toFixed(1)} MW`);
console.log(` Electrical Load:    ${(mep.electrical.mainSwitchboard.maximumDemand / 1000).toFixed(1)} MW`);
console.log(` Passenger Lifts:    ${mep.lifts.passenger.count} @ ${mep.lifts.passenger.speed}m/s`);
console.log(` Sprinkler Heads:    ${mep.fire.sprinklerHeadCount}`);
console.log(` Cable Length:       ${(mep.electrical.cableLength / 1000).toFixed(1)} km`);

// Fire Engineering Report
console.log('\n🔥 FIRE ENGINEERING REPORT:');
console.log('═══════════════════════════════════════════════════════════');
const fire = skyscraper.fire.getFireReport();
console.log(` Total Occupants:    ${fire.occupancy.totalOccupants} people`);
console.log(` Exit Stairs:        ${fire.egress.exitStairs}`);
console.log(` Sprinkler Heads:    ${fire.suppression.sprinklerHeadCount}`);
console.log(` Smoke Detectors:    ${fire.detection.smokeDetectors}`);
console.log(` Structural Rating:  ${fire.fireRating.structuralElements} minutes`);

// Compliance Check
console.log('\n✅ CODE COMPLIANCE CHECK:');
console.log('═══════════════════════════════════════════════════════════');
const complianceReport = skyscraper.compliance.runFullComplianceCheck();
console.log(` Compliance Score:   ${complianceReport.complianceScore}%`);
console.log(` Status:             ${complianceReport.status}`);
console.log(` Violations:         ${complianceReport.summary.violations}`);
console.log(` Warnings:           ${complianceReport.summary.warnings}`);
console.log(` Passed Checks:      ${complianceReport.summary.passed}`);

// Cost Estimation
console.log('\n💰 COST ESTIMATION ENGINE:');
console.log('═══════════════════════════════════════════════════════════');
const costReport = skyscraper.costEstimator.generateFullEstimate();
console.log(` Total Project Cost: $${(costReport.summary.totalProjectCost / 1000000).toFixed(2)} Million`);
console.log(` Cost per m²:        $${costReport.summary.costPerSqm.toFixed(0)}`);
console.log(` Construction Cost:  $${(costReport.summary.constructionCost / 1000000).toFixed(2)} Million`);
console.log(` Benchmark Rating:   ${costReport.benchmarks.comparison}`);

// Construction Logistics
console.log('\n🚧 CONSTRUCTION LOGISTICS PLAN:');
console.log('═══════════════════════════════════════════════════════════');
const logistics = skyscraper.logistics.generateLogisticsPlan();
console.log(` Site Utilisation:   ${logistics.siteUtilisation.utilisationPercentage}%`);
console.log(` Peak Workers:       ${logistics.workerFacilities.peakOnSite}`);
console.log(` Tower Cranes:       ${logistics.hoistAndCranePositions.towerCranes.length}`);
console.log(` Passenger Hoists:   ${logistics.hoistAndCranePositions.passengerHoists.length}`);

// Crane Lift Schedule
console.log('\n🏗️  CRANE LIFT SCHEDULER:');
console.log('═══════════════════════════════════════════════════════════');
const craneSchedule = skyscraper.craneScheduler.generateLiftSchedule();
console.log(` Total Lifts:        ${craneSchedule.totalLifts}`);
console.log(` Average Duration:   ${craneSchedule.liftCycleAnalysis.averageLiftDuration} minutes`);
console.log(` Lifts per Day:      ${craneSchedule.liftCycleAnalysis.liftsPerDay}`);
console.log(` Crane Utilisation:  ${craneSchedule.utilisationAnalysis.utilisationPercentage}%`);

// Carbon Footprint
console.log('\n🌱 CARBON FOOTPRINT CALCULATION:');
console.log('═══════════════════════════════════════════════════════════');
const carbon = skyscraper.carbon.calculateFullFootprint();
console.log(` Total Embodied:     ${(carbon.summary.totalEmbodiedCarbon / 1000).toFixed(1)} Tonnes CO₂e`);
console.log(` Lifecycle Carbon:   ${(carbon.summary.totalLifecycleCarbon / 1000).toFixed(1)} Tonnes CO₂e`);
console.log(` Carbon per m²:      ${carbon.summary.carbonPerSqm} kg CO₂e/m²`);
console.log(` Rating:             ${carbon.benchmarks.rating}`);

// Transport & Parking Planning
console.log('\n🚗 TRANSPORT & PARKING PLAN:');
console.log('═══════════════════════════════════════════════════════════');
const parking = skyscraper.transportParking.recalculate();
console.log(` Car Parking Required:  ${parking.summary.totalCarParks} spaces`);
console.log(` Bicycle Parking:       ${parking.summary.totalBicycleParks} spaces`);
console.log(` Loading Bays:          ${parking.summary.loadingBays} bays`);
console.log(` Basement Levels:       ${parking.carParking.basementLevelsRequired} levels`);
console.log(` Parking Area:          ${(parking.summary.parkingGFA / 1000).toFixed(1)} 000 m²`);

// Accessibility Compliance Audit
console.log('\n♿ ACCESSIBILITY COMPLIANCE AUDIT:');
console.log('═══════════════════════════════════════════════════════════');
const accessibility = skyscraper.accessibilityAudit.getReport();
console.log(` Compliance Standard:   ${accessibility.standard}`);
if (accessibility.criteriaNote) console.log(` Note:                 ${accessibility.criteriaNote}`);
console.log(` Compliance Score:      ${accessibility.complianceScore}%`);
console.log(` Status:                ${accessibility.status}`);
console.log(` Checks Passed:         ${accessibility.summary.passed} / ${accessibility.summary.totalChecks}`);

// Pedestrian Wind Comfort Analysis
console.log('\n💨 PEDESTRIAN WIND COMFORT ANALYSIS:');
console.log('═══════════════════════════════════════════════════════════');
const windComfort = skyscraper.windComfort.getReport();
console.log(` Reference Wind Speed:  ${windComfort.referenceWindSpeed.toFixed(1)} m/s`);
console.log(` Max Ground Wind Speed: ${windComfort.summary.maximumGroundWindSpeed.toFixed(1)} m/s`);
console.log(` Average Wind Speed:    ${windComfort.summary.averagePedestrianWindSpeed.toFixed(1)} m/s`);
console.log(` Comfort Rating:        ${windComfort.summary.comfortRating}`);
console.log(` Acceptable Area:       ${windComfort.summary.acceptableAreaPercentage}%`);
console.log(` Mitigation Required:   ${windComfort.summary.mitigationRequired ? 'YES' : 'NO'}`);

// Construction Risk Assessment
console.log('\n⚠️  CONSTRUCTION RISK ASSESSMENT:');
console.log('═══════════════════════════════════════════════════════════');
const riskAssessment = skyscraper.riskAssessment.getReport();
console.log(` Identified Hazards:    ${riskAssessment.summary.totalHazards}`);
console.log(` HIGH Risks:            ${riskAssessment.summary.highRisks}`);
console.log(` EXTREME Risks:         ${riskAssessment.summary.extremeRisks}`);
console.log(` Overall Risk Rating:   ${riskAssessment.summary.overallRiskRating}`);
console.log(` Safety Score:          ${riskAssessment.summary.safetyScore}%`);

// Generate Export Reports
console.log('\n📄 EXPORTING DOCUMENTATION:');
console.log('═══════════════════════════════════════════════════════════');

if (args['no-reports']) {
    console.log(' Skipped (--no-reports)');
} else {
    const reports = new ReportGenerator(skyscraper);
    try {
        mkdirSync(args.out, { recursive: true });
        const generated = await reports.exportAllReports(args.out, formats.filter(f => f === 'pdf' || f === 'xlsx'));
        generated.forEach(report => {
            console.log(` ✅ Generated: ${report.path}`);
        });
        if (formats.includes('ifc')) {
            const file = join(args.out, 'Building.ifc');
            writeFileSync(file, skyscraper.ifcExporter.generateIFC());
            console.log(` ✅ Generated: ${file}`);
        }
        if (formats.includes('dxf')) {
            const floor = join(args.out, 'FloorPlan-L1.dxf');
            writeFileSync(floor, skyscraper.dxfExporter.exportFloorPlan(1));
            console.log(` ✅ Generated: ${floor}`);
            const site = join(args.out, 'SitePlan.dxf');
            writeFileSync(site, skyscraper.dxfExporter.exportSitePlan());
            console.log(` ✅ Generated: ${site}`);
        }
        console.log('\n✅ All reports exported successfully');
    } catch (err) {
        console.error('❌ Report export failed:', err.message);
        process.exitCode = 1;
    }
}

// Carbon Budget Status
console.log('\n💚 CARBON BUDGET MONITOR:');
console.log('═══════════════════════════════════════════════════════════');
skyscraper.carbonBudget.setBudgetFromPreset('NZ_PATHWAY');
const budgetStatus = skyscraper.carbonBudget.getStatus();
if (!budgetStatus.error) {
  console.log(` Budget (NZ Pathway):   ${budgetStatus.budget} tCO₂e`);
  console.log(` Actual Embodied:       ${budgetStatus.actual} tCO₂e`);
  console.log(` Budget Used:           ${budgetStatus.percentUsed}%  [${budgetStatus.status}]`);
  if (budgetStatus.biggestContributor) {
    console.log(` Biggest contributor:   ${budgetStatus.biggestContributor.material} (${budgetStatus.biggestContributor.percentage}%)`);
  }
}

// Climate Scenarios
console.log('\n🌍 CLIMATE SCENARIO MODELLER:');
console.log('═══════════════════════════════════════════════════════════');
const climateReport = skyscraper.climateScenarios.getReportTable();
Object.entries(climateReport.scenarios).forEach(([_key, s]) => {
  console.log(` ${s.label.padEnd(22)}: ${s.totalOperationalCarbonTCO2e.toLocaleString()} tCO₂e operational over 100yr`);
});
console.log(` Climate risk:          ${climateReport.summary.recommendation.split('—')[0].trim()}`);

// Sequence Animator
console.log('\n🏗️  CONSTRUCTION SEQUENCE ANIMATOR:');
console.log('═══════════════════════════════════════════════════════════');
skyscraper.sequenceAnimator.generateTimeline();
console.log(` Programme weeks:       ${skyscraper.sequenceAnimator.totalWeeks}`);
console.log(` Facade lag:            ${skyscraper.sequenceAnimator._facadeLagFloors} floors behind structure`);

// Standard gap completions
console.log('\n🔩 REINFORCEMENT BAR SCHEDULE (preliminary):');
console.log('═══════════════════════════════════════════════════════════');
const rebar = skyscraper.structural.generateRebarSchedule();
console.log(` Bar marks:            ${rebar.bars.length}`);
console.log(` Total (incl. waste):   ${rebar.summary.totalTonnes} t (${rebar.summary.kgPerM2GrossFloor} kg/m² GFA)`);

console.log('\n💡 ARTIFICIAL LIGHTING (typical floor):');
console.log('═══════════════════════════════════════════════════════════');
skyscraper.lighting.getReportLines().forEach(line => console.log(' ' + line));

console.log('\n📑 SPECIFICATIONS:');
console.log('═══════════════════════════════════════════════════════════');
console.log(` Sections drafted:     ${skyscraper.specifications.generateAll().length}`);

console.log('\n🏛️  BUILDING CONSENT PACK (draft):');
console.log('═══════════════════════════════════════════════════════════');
const consentPack = skyscraper.consentPack.generate();
console.log(` Documents required:   ${consentPack.documentRegister.length}`);
console.log(` Open items:           ${consentPack.openItems.length}`);

if (args['site-data'] !== undefined || args.site !== undefined) {
  printSiteCheck();
}

console.log('\n✅ ✅ ✅ FULL SKYSCRAPER SYSTEM COMPLETE ✅ ✅ ✅');
console.log('\n ═══════════════════════════════════════════════════════');
console.log('  ✅ Core Parametric Building Model');
console.log('  ✅ Full Structural Engineering Design');
console.log('  ✅ Facade Aesthetics & Engineering');
console.log('  ✅ 8 Construction Trade Work Packs');
console.log('  ✅ Full Maintenance & Lifecycle Planning');
console.log('\n⚡ ANY SINGLE PARAMETER CHANGE AUTOMATICALLY UPDATES:');
console.log('   Core Model → Structural → Facade → All Trade Packs → Maintenance Plan');
