/**
 * TPT Skyscraper Designer - Core Parametric Building Model
 * Single Source of Truth - All outputs are generated from this model
 */

import { v4 as uuidv4 } from 'uuid';
import { BuildingServicesCoordination } from '../modules/BuildingServicesCoordination.js';
import { LiftTrafficAnalysis } from '../modules/LiftTrafficAnalysis.js';
import { SmokeControlDesign } from '../modules/SmokeControlDesign.js';
import { EnergyModelling } from '../modules/EnergyModelling.js';
import { DaylightAnalysis } from '../modules/DaylightAnalysis.js';
import { AcousticPerformance } from '../modules/AcousticPerformance.js';

export class BuildingModel {
    constructor(params = {}) {
        this.id = uuidv4();
        this.created = new Date();
        this.modified = new Date();
        
        // Base Building Parameters
        this.parameters = {
            storeys: params.storeys || 60,
            groundFloorHeight: params.groundFloorHeight || 6.0,
            typicalFloorHeight: params.typicalFloorHeight || 3.9,
            mechanicalFloorInterval: params.mechanicalFloorInterval || 15,
            buildingWidth: params.buildingWidth || 42,
            buildingDepth: params.buildingDepth || 42,
            coreRatio: params.coreRatio || 0.22,
            facadeGridX: params.facadeGridX || 4.2,
            facadeGridY: params.facadeGridY || 3.9,
            
            // Structural Parameters
            concreteStrength: params.concreteStrength || 80,
            steelGrade: params.steelGrade || 350,
            windLoad: params.windLoad || 1.2,
            seismicZone: params.seismicZone || 3,
            
            // Location Parameters
            latitude: params.latitude || -36.8485,
            longitude: params.longitude || 174.7633,
            timezone: params.timezone || 'Pacific/Auckland'
        };

        // Calculated Properties
        this.calculateDerivedProperties();
        
        // Discipline Modules
        this.architectural = null;
        this.structural = null;
        this.services = null;
        this.facade = null;
        this.construction = null;
        
        // Advanced Engineering Modules (Phase 4)
        this.servicesCoordination = null;
        this.liftTraffic = null;
        this.smokeControl = null;
        this.energyModel = null;
        this.daylight = null;
        this.acoustics = null;
    }

    calculateDerivedProperties() {
        const p = this.parameters;
        
        // Calculate total height
        const mechanicalFloors = Math.floor(p.storeys / p.mechanicalFloorInterval);
        const typicalFloors = p.storeys - 1 - mechanicalFloors;
        
        this.totalHeight = 
            p.groundFloorHeight + 
            (typicalFloors * p.typicalFloorHeight) + 
            (mechanicalFloors * 5.5) +
            4.0; // Roof equipment allowance
            
        this.floorArea = p.buildingWidth * p.buildingDepth;
        this.grossFloorArea = this.floorArea * p.storeys;
        this.netLettableArea = this.grossFloorArea * (1 - p.coreRatio);
        
        this.facadeArea = 2 * this.totalHeight * (p.buildingWidth + p.buildingDepth);
        
        this.totalWeight = this.grossFloorArea * 650; // kg total building mass
        
        // Generate floor stack
        this.floors = this.generateFloorStack();
    }

    generateFloorStack() {
        const floors = [];
        let currentElevation = 0;
        
        for (let level = 0; level <= this.parameters.storeys; level++) {
            const floor = {
                level,
                elevation: currentElevation,
                type: level === 0 ? 'GROUND' : 
                      level % this.parameters.mechanicalFloorInterval === 0 ? 'MECHANICAL' : 
                      level === this.parameters.storeys ? 'ROOF' : 'TYPICAL',
                height: level === 0 ? this.parameters.groundFloorHeight :
                        level % this.parameters.mechanicalFloorInterval === 0 ? 5.5 :
                        this.parameters.typicalFloorHeight
            };
            
            currentElevation += floor.height;
            floors.push(floor);
        }
        
        return floors;
    }

    getFloor(level) {
        return this.floors[level];
    }

    updateParameter(key, value) {
        this.parameters[key] = value;
        this.modified = new Date();
        this.calculateDerivedProperties();
        
        // Trigger cascade update on all dependent modules
        if (this.architectural) this.architectural.recalculate();
        if (this.structural) this.structural.recalculate();
        if (this.services) this.services.recalculate();
        if (this.facade) this.facade.recalculate();
        if (this.construction) this.construction.recalculate();
        
        // Advanced Engineering Module recalculation
        if (this.servicesCoordination) this.servicesCoordination.recalculate();
        if (this.liftTraffic) this.liftTraffic.performAnalysis();
        if (this.smokeControl) this.smokeControl.calculateSystems();
        if (this.energyModel) this.energyModel.runSimulation();
        if (this.daylight) this.daylight.runDaylightAnalysis();
        if (this.acoustics) this.acoustics.calculateAcoustics();
    }

    exportModel() {
        return {
            id: this.id,
            parameters: this.parameters,
            totalHeight: this.totalHeight,
            grossFloorArea: this.grossFloorArea,
            netLettableArea: this.netLettableArea,
            facadeArea: this.facadeArea,
            totalWeight: this.totalWeight,
            floors: this.floors,
            generated: new Date()
        };
    }
}