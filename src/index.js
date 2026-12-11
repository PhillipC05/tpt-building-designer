 /**
 * TPT Skyscraper Designer Main Entry Point
 */

import { BuildingModel } from './core/BuildingModel.js';
import { StructuralEngine } from './modules/StructuralEngine.js';
import { FacadeDesigner } from './modules/FacadeDesigner.js';
import { MaintenanceSystem } from './modules/MaintenanceSystem.js';
import standardsRegistry from './core/StandardsRegistry.js';
import { MEPSystem } from './modules/MEPSystem.js';
import { FireEngineering } from './modules/FireEngineering.js';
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
import TransportParkingPlanner from './modules/TransportParkingPlanner.js';
import AccessibilityComplianceAuditor from './modules/AccessibilityComplianceAuditor.js';
import PedestrianWindComfortAnalysis from './modules/PedestrianWindComfortAnalysis.js';
import ConstructionRiskAssessment from './modules/ConstructionRiskAssessment.js';
import DesignOptionComparator from './modules/DesignOptionComparator.js';
import WaterManagementDrainageDesign from './modules/WaterManagementDrainageDesign.js';
import VerticalTransportationOptimiser from './modules/VerticalTransportationOptimiser.js';
import FacadeThermalBridgingAnalysis from './modules/FacadeThermalBridgingAnalysis.js';
import ConstructabilityReviewEngine from './modules/ConstructabilityReviewEngine.js';
import InterTenancyAcousticSeparation from './modules/InterTenancyAcousticSeparation.js';
import ParametricConstraintSolver from './modules/ParametricConstraintSolver.js';
import RegressionTestingBenchmark from './modules/RegressionTestingBenchmark.js';
import SensitivityUncertaintyAnalysis from './modules/SensitivityUncertaintyAnalysis.js';
import BCFExportEngine from './modules/BCFExportEngine.js';
import QuantitySurveyorBenchmark from './modules/QuantitySurveyorBenchmark.js';
import EarthquakeDamageSimulation from './modules/EarthquakeDamageSimulation.js';
import EmergencyEvacuationModelling from './modules/EmergencyEvacuationModelling.js';
import CalculationProgressIndicator from './modules/CalculationProgressIndicator.js';
import { MEPWiringVisualization } from './modules/MEPWiringVisualization.js';
import { StructuralBendingMomentDiagrams } from './modules/StructuralBendingMomentDiagrams.js';
import { ConstructionProgrammeGanttGenerator } from './modules/ConstructionProgrammeGanttGenerator.js';
import { CodeComplianceReportGenerator } from './modules/CodeComplianceReportGenerator.js';
import { ElementQuantityTakeoff } from './modules/ElementQuantityTakeoff.js';
import { EmbodiedCarbonReportingDashboard } from './modules/EmbodiedCarbonReportingDashboard.js';
import { CostRiskSensitivityAnalysis } from './modules/CostRiskSensitivityAnalysis.js';
import DesignOptimiser from './modules/DesignOptimiser.js';
import UndoRedoHistory from './modules/UndoRedoHistory.js';
import * as AmenityFloorPresets from './modules/AmenityFloorPresets.js';
import * as ParameterPresetFavourites from './modules/ParameterPresetFavourites.js';
import * as ContextualHelpSystem from './modules/ContextualHelpSystem.js';
import CarbonBudgetMonitor from './modules/CarbonBudgetMonitor.js';
import SubcontractorTenderEngine from './modules/SubcontractorTenderEngine.js';
import ConstructionSequenceAnimator from './modules/ConstructionSequenceAnimator.js';
import ClimateScenarioModeller from './modules/ClimateScenarioModeller.js';
import DXFExporter from './modules/DXFExporter.js';
import AIAssistant from './modules/AIAssistant.js';
import EPDIntegration from './modules/EPDIntegration.js';
import LivePricingIntegration from './modules/LivePricingIntegration.js';
import PrimaveraExporter from './modules/PrimaveraExporter.js';
import GISContextLoader from './modules/GISContextLoader.js';
import SiteDataImporter from './modules/SiteDataImporter.js';
import ArtificialLightingDesign from './modules/ArtificialLightingDesign.js';
import SpecificationWriter from './modules/SpecificationWriter.js';
import BuildingConsentPackGenerator from './output/BuildingConsentPackGenerator.js';

// Reference design used when no overrides are given: 60-storey Auckland tower
const DEFAULT_PARAMETERS = {
    storeys: 60,
    buildingWidth: 42,
    buildingDepth: 42,
    typicalFloorHeight: 3.9,
};

/**
 * Create a fully wired skyscraper design. Silent: no console output and no
 * file writes, so it is safe to import from the browser GUI and tests.
 * Use src/cli.js for the printed report and exported documents.
 *
 * @param {object} [options]
 * @param {object} [options.parameters] - BuildingModel parameters; override the reference tower
 * @param {string} [options.region='NZ'] - standards region code (see StandardsRegistry)
 */
// Amenity types a floor can take. They match the layouts in FloorPlanGenerator.
export const AMENITY_TYPES = Object.freeze([
    'retail', 'restaurant', 'gym', 'pool', 'helipad', 'hotel', 'service', 'storage',
    'vault', 'carpark', 'lobby', 'endoftrip', 'fireservices', 'office',
]);

// Floor amenities from a parameter file: { "<level>": "<amenity type>" }
function applyAmenities(building, amenities) {
    if (amenities === null || amenities === undefined) return;
    if (typeof amenities !== 'object' || Array.isArray(amenities)) {
        throw new Error('amenities must be an object of level → amenity type');
    }
    for (const [level, type] of Object.entries(amenities)) {
        const n = Number(level);
        if (!Number.isInteger(n)) throw new Error(`amenity level "${level}" must be a whole number`);
        if (!AMENITY_TYPES.includes(type)) {
            throw new Error(`unknown amenity "${type}" on level ${level}; use one of: ${AMENITY_TYPES.join(', ')}`);
        }
        building.setFloorAmenity(n, type); // throws if the level is outside the building
    }
}

export function createSkyscraper({ parameters = {}, region = 'NZ' } = {}) {
    // Building jurisdiction - CHANGE THIS FOR ANY COUNTRY
    standardsRegistry.setRegion(region);

    // `amenities` is not a BuildingModel parameter; it is applied once the building exists
    const { amenities = {}, ...designParameters } = parameters;

    const skyscraper = new BuildingModel({
        ...DEFAULT_PARAMETERS,
        windLoad: standardsRegistry.getRegionalFactor('windLoadFactor'),
        seismicZone: standardsRegistry.getRegionalFactor('seismicZoneFactor'),
        ...designParameters,
    });

    // Attach discipline modules to building model - ORDER IS IMPORTANT!
    skyscraper.structural = new StructuralEngine(skyscraper);
    skyscraper.facade = new FacadeDesigner(skyscraper);
    skyscraper.maintenance = new MaintenanceSystem(skyscraper);
    skyscraper.mep = new MEPSystem(skyscraper);
    skyscraper.fire = new FireEngineering(skyscraper);
    skyscraper.compliance = new CodeComplianceChecker(skyscraper);
    

    // Dependent modules that require above modules to already be attached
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
    skyscraper.transportParking = new TransportParkingPlanner(skyscraper);
    skyscraper.accessibilityAudit = new AccessibilityComplianceAuditor(skyscraper);
    skyscraper.windComfort = new PedestrianWindComfortAnalysis(skyscraper);
    skyscraper.riskAssessment = new ConstructionRiskAssessment(skyscraper);
    skyscraper.designComparator = new DesignOptionComparator();
    skyscraper.waterManagement = new WaterManagementDrainageDesign(skyscraper);
    skyscraper.liftOptimiser = new VerticalTransportationOptimiser(skyscraper);
    skyscraper.thermalBridging = new FacadeThermalBridgingAnalysis(skyscraper);
    skyscraper.constructabilityReview = new ConstructabilityReviewEngine(skyscraper);
    skyscraper.acousticSeparation = new InterTenancyAcousticSeparation(skyscraper);
    skyscraper.constraintSolver = new ParametricConstraintSolver(skyscraper);
    skyscraper.regressionTesting = new RegressionTestingBenchmark(skyscraper);
    skyscraper.sensitivityAnalysis = new SensitivityUncertaintyAnalysis(skyscraper);
    skyscraper.bcfExport = new BCFExportEngine(skyscraper);
    skyscraper.qsBenchmark = new QuantitySurveyorBenchmark(skyscraper);
    skyscraper.earthquakeSimulation = new EarthquakeDamageSimulation(skyscraper);
    skyscraper.evacuationModel = new EmergencyEvacuationModelling(skyscraper);
    skyscraper.progress = new CalculationProgressIndicator();
    skyscraper.costRiskAnalysis = new CostRiskSensitivityAnalysis(skyscraper);
    skyscraper.designOptimiser = new DesignOptimiser(skyscraper);
    // Building3DRenderer requires DOM container element - will be initialized by frontend GUI
    // skyscraper.renderer3d = new Building3DRenderer(null, skyscraper);
    skyscraper.undoHistory = new UndoRedoHistory(skyscraper);
    skyscraper.amenityPresets = AmenityFloorPresets;
    skyscraper.presetFavourites = ParameterPresetFavourites;
    skyscraper.helpSystem = ContextualHelpSystem;
    skyscraper.mepWiring = new MEPWiringVisualization(skyscraper);
    skyscraper.bendingMoments = new StructuralBendingMomentDiagrams(skyscraper);
    skyscraper.ganttGenerator = new ConstructionProgrammeGanttGenerator(skyscraper);
    skyscraper.complianceReports = new CodeComplianceReportGenerator(skyscraper);
    skyscraper.quantityTakeoff = new ElementQuantityTakeoff(skyscraper);
    skyscraper.carbonDashboard = new EmbodiedCarbonReportingDashboard(skyscraper);
    
    // New modules — Phase 2
    skyscraper.carbonBudget = new CarbonBudgetMonitor(skyscraper);
    skyscraper.tenderEngine = new SubcontractorTenderEngine(skyscraper);
    skyscraper.sequenceAnimator = new ConstructionSequenceAnimator(skyscraper);
    skyscraper.climateScenarios = new ClimateScenarioModeller(skyscraper);
    skyscraper.dxfExporter = new DXFExporter(skyscraper);
    skyscraper.aiAssistant = new AIAssistant(skyscraper);
    skyscraper.epdIntegration = new EPDIntegration();
    skyscraper.livePricing = new LivePricingIntegration();
    skyscraper.primaveraExporter = new PrimaveraExporter(skyscraper);
    skyscraper.gisContext = new GISContextLoader(skyscraper);
    skyscraper.siteData = new SiteDataImporter(skyscraper);
    
    // Standard gap completions
    skyscraper.lighting = new ArtificialLightingDesign(skyscraper);
    skyscraper.specifications = new SpecificationWriter(skyscraper);
    skyscraper.consentPack = new BuildingConsentPackGenerator(skyscraper);

    applyAmenities(skyscraper, amenities);
    return skyscraper;
}

// Default instance kept for the browser GUI, which imports the shared design
const skyscraper = createSkyscraper();
export default skyscraper;
