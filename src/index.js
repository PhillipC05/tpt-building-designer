/**
 * TPT Skyscraper Designer Main Entry Point
 */

import { BuildingModel } from './core/BuildingModel.js';
import { TradePackGenerator } from './output/TradePackGenerator.js';
import { StructuralEngine } from './modules/StructuralEngine.js';
import { FacadeDesigner } from './modules/FacadeDesigner.js';
import { MaintenanceSystem } from './modules/MaintenanceSystem.js';
import standardsRegistry from './core/StandardsRegistry.js';
import materialsRegistry from './core/MaterialsRegistry.js';
import { MEPSystem } from './modules/MEPSystem.js';
import { FireEngineering } from './modules/FireEngineering.js';
import { ReportGenerator } from './output/ReportGenerator.js';
import CodeComplianceChecker from './modules/CodeComplianceChecker.js';
import CostEstimationEngine from './modules/CostEstimationEngine.js';
import ConstructionLogisticsPlanner from './modules/ConstructionLogisticsPlanner.js';
import CraneLiftScheduler from './modules/CraneLiftScheduler.js';
import CarbonFootprintCalculator from './modules/CarbonFootprintCalculator.js';
import { BuildingServicesCoordination } from './modules/BuildingServicesCoordination.js';
import { LiftTrafficAnalysis } from './modules/LiftTrafficAnalysis.js';
import { SmokeControlDesign } from './modules/SmokeControlDesign.js';
import { EnergyModelling } from './modules/EnergyModelling.js';
import { DaylightAnalysis } from './modules/DaylightAnalysis.js';
import { AcousticPerformance } from './modules/AcousticPerformance.js';
import { ThreeDViewer } from './modules/ThreeDViewer.js';
import { FloorPlanGenerator } from './modules/FloorPlanGenerator.js';
import { RenderingEngine } from './modules/RenderingEngine.js';
import { IFCExporter } from './modules/IFCExporter.js';

console.log('╔══════════════════════════════════════════════════════════╗');
console.log('║                TPT SKYSCRAPER DESIGNER                  ║');
console.log('╚══════════════════════════════════════════════════════════╝');

// Set building jurisdiction - CHANGE THIS FOR ANY COUNTRY
standardsRegistry.setRegion('NZ');
console.log(`🌍 Compliance Standard set to: ${standardsRegistry.standards[standardsRegistry.currentRegion].name}`);

// Create new skyscraper instance - 60 storey Auckland tower
const skyscraper = new BuildingModel({
    storeys: 60,
    buildingWidth: 42,
    buildingDepth: 42,
    typicalFloorHeight: 3.9,
    windLoad: standardsRegistry.getRegionalFactor('windLoadFactor'),
    seismicZone: standardsRegistry.getRegionalFactor('seismicZoneFactor')
});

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

// Export full model data
const modelData = skyscraper.exportModel();

console.log('\n📋 Building Floor Stack:');
console.log(' Level  Type        Elevation   Height');
console.log('────────────────────────────────────────');
skyscraper.floors.slice(0, 10).forEach(floor => {
    console.log(` ${floor.level.toString().padStart(4)}   ${floor.type.padEnd(10)}  ${floor.elevation.toFixed(1).padStart(6)}m  ${floor.height.toFixed(1)}m`);
});
console.log(' ...');

console.log('\n⚡ System Ready: Change any parameter and all calculations automatically cascade');

// Generate Trade Packs
console.log('\n📦 GENERATING TRADE WORK PACKS:');
console.log('═══════════════════════════════════════════════════════════');

const tradeGenerator = new TradePackGenerator(skyscraper);
const allPacks = tradeGenerator.generateAllPacks();

Object.entries(allPacks).forEach(([code, pack]) => {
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

// Attach discipline modules to building model
skyscraper.structural = new StructuralEngine(skyscraper);
skyscraper.facade = new FacadeDesigner(skyscraper);
skyscraper.maintenance = new MaintenanceSystem(skyscraper);
skyscraper.mep = new MEPSystem(skyscraper);
skyscraper.fire = new FireEngineering(skyscraper);
skyscraper.compliance = new CodeComplianceChecker(skyscraper);
skyscraper.costEstimator = new CostEstimationEngine(skyscraper);
skyscraper.logistics = new ConstructionLogisticsPlanner(skyscraper);
skyscraper.craneScheduler = new CraneLiftScheduler(skyscraper);
skyscraper.carbon = new CarbonFootprintCalculator(skyscraper);
skyscraper.servicesCoordination = new BuildingServicesCoordination(skyscraper);
skyscraper.liftTraffic = new LiftTrafficAnalysis(skyscraper);
skyscraper.smokeControl = new SmokeControlDesign(skyscraper);
skyscraper.energy = new EnergyModelling(skyscraper);
skyscraper.daylight = new DaylightAnalysis(skyscraper);
skyscraper.acoustics = new AcousticPerformance(skyscraper);
skyscraper.viewer3d = new ThreeDViewer(skyscraper);
skyscraper.floorPlanGenerator = new FloorPlanGenerator(skyscraper);
skyscraper.renderingEngine = new RenderingEngine(skyscraper.viewer3d);
skyscraper.ifcExporter = new IFCExporter(skyscraper);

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

// Generate Export Reports
console.log('\n📄 EXPORTING DOCUMENTATION:');
console.log('═══════════════════════════════════════════════════════════');

const reports = new ReportGenerator(skyscraper);
reports.exportAllReports('./output').then(generated => {
    generated.forEach(report => {
        console.log(` ✅ Generated: ${report.path}`);
    });
    console.log('\n✅ All reports exported successfully');
});

console.log('\n✅ ✅ ✅ FULL SKYSCRAPER SYSTEM COMPLETE ✅ ✅ ✅');
console.log('\n ═══════════════════════════════════════════════════════');
console.log('  ✅ Core Parametric Building Model');
console.log('  ✅ Full Structural Engineering Design');
console.log('  ✅ Facade Aesthetics & Engineering');
console.log('  ✅ 8 Construction Trade Work Packs');
console.log('  ✅ Full Maintenance & Lifecycle Planning');
console.log('\n⚡ ANY SINGLE PARAMETER CHANGE AUTOMATICALLY UPDATES:');
console.log('   Core Model → Structural → Facade → All Trade Packs → Maintenance Plan');

export default skyscraper;
