/**
 * TPT Skyscraper Designer - Core Parametric Building Model
 * Single Source of Truth - All outputs are generated from this model
 */

import { v4 as uuidv4 } from 'uuid';
import { ModuleManager } from './ModuleManager.js';

const VALIDATION_RULES = {
    storeys: { min: 1, max: 250, default: 60 },
    buildingWidth: { min: 5, max: 150, default: 42 },
    buildingDepth: { min: 5, max: 150, default: 42 },
    typicalFloorHeight: { min: 2.4, max: 8.0, default: 3.9 },
    groundFloorHeight: { min: 2.4, max: 12.0, default: 6.0 },
    coreRatio: { min: 0.10, max: 0.50, default: 0.22 },
    facadeGridX: { min: 1.0, max: 12.0, default: 4.2 },
    facadeGridY: { min: 1.0, max: 8.0, default: 3.9 },
    mechanicalFloorInterval: { min: 5, max: 50, default: 15 },
    concreteStrength: { min: 20, max: 150, default: 80 },
    steelGrade: { min: 250, max: 600, default: 350 },
    windLoad: { min: 0.5, max: 5.0, default: 1.2 },
    seismicZone: { min: 0, max: 5, default: 3 },
    latitude: { min: -90, max: 90, default: -36.8485 },
    longitude: { min: -180, max: 180, default: 174.7633 }
};

export class BuildingModel {
    constructor(params = {}) {
        this.id = uuidv4();
        this.created = new Date();
        this.modified = new Date();
        
        // Base Building Parameters with validation
        this.parameters = {};
        this._validateAndSetParameters(params);
        
        // Module Manager for dependency-ordered cascade
        this.moduleManager = new ModuleManager(this);

        // Calculated Properties
        this.calculateDerivedProperties();
    }

    /**
     * Validate a single parameter value against rules
     */
    static validateParam(key, value) {
        const rules = VALIDATION_RULES[key];
        if (!rules) return { valid: true, value };

        let parsed = value;
        if (typeof parsed === 'string') {
            parsed = parseFloat(parsed);
        }

        if (isNaN(parsed) || parsed === null || parsed === undefined) {
            return { valid: false, error: `${key} must be a number`, value: rules.default };
        }

        if (parsed < rules.min) {
            return { valid: false, error: `${key} (${parsed}) below minimum ${rules.min}. Clamped.`, value: rules.min };
        }

        if (parsed > rules.max) {
            return { valid: false, error: `${key} (${parsed}) above maximum ${rules.max}. Clamped.`, value: rules.max };
        }

        return { valid: true, value: parsed };
    }

    /**
     * Validate and set all parameters with clamping and defaults
     */
    _validateAndSetParameters(params) {
        const validated = {};
        const warnings = [];

        for (const [key, rules] of Object.entries(VALIDATION_RULES)) {
            const rawValue = params[key] !== undefined ? params[key] : rules.default;
            const result = BuildingModel.validateParam(key, rawValue);
            validated[key] = result.value;
            if (!result.valid) {
                warnings.push(result.error);
            }
        }

        // Copy through any custom/extended parameters not in validation rules
        for (const key of Object.keys(params)) {
            if (!VALIDATION_RULES[key]) {
                validated[key] = params[key];
            }
        }

        this.parameters = validated;
        this._validationWarnings = warnings;
    }

    /**
     * Get validation warnings from last parameter update
     */
    getValidationWarnings() {
        return this._validationWarnings || [];
    }

    calculateDerivedProperties() {
        const p = this.parameters;
        
        // Calculate total height with mechanical floors
        // The top floor (level === storeys) is always ROOF, never mechanical
        const rawMechanicalFloors = Math.max(0, Math.floor(p.storeys / p.mechanicalFloorInterval));
        const mechanicalFloors = (p.storeys % p.mechanicalFloorInterval === 0)
            ? rawMechanicalFloors - 1
            : rawMechanicalFloors;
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
        
        // Slab area (same as floor area per level * number of floors - core loss)
        this.slabArea = this.floorArea * p.storeys * (1 - p.coreRatio * 0.3);
        
        this.totalWeight = this.grossFloorArea * 650; // kg total building mass
        
        this.totalCost = this.grossFloorArea * 4250; // $4250 per m² average construction cost
        
        // Perimeter length for foundation and facade calculations
        this.perimeterLength = 2 * (p.buildingWidth + p.buildingDepth);
        
        // Core dimensions
        const coreSize = Math.sqrt(this.floorArea * p.coreRatio);
        this.coreWidth = coreSize;
        this.coreDepth = coreSize;
        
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
                      level === this.parameters.storeys ? 'ROOF' :
                      level % this.parameters.mechanicalFloorInterval === 0 ? 'MECHANICAL' : 'TYPICAL',
                amenityType: null,
                height: level === 0 ? this.parameters.groundFloorHeight :
                        level === this.parameters.storeys ? 4.0 :
                        level % this.parameters.mechanicalFloorInterval === 0 ? 5.5 :
                        this.parameters.typicalFloorHeight
            };
            
            currentElevation += floor.height;
            floors.push(floor);
        }
        
        return floors;
    }

    getFloor(level) {
        return this.floors[level] || null;
    }

    /**
     * Cascade: recalculate core properties and trigger all modules
     */
    _cascade(changedParams = []) {
        this.modified = new Date();
        this.calculateDerivedProperties();
        this.moduleManager.recalculateAll(changedParams);
    }

    updateParameter(key, value) {
        if (!(key in this.parameters)) return false;
        
        const result = BuildingModel.validateParam(key, value);
        this.parameters[key] = result.value;
        this._cascade([key]);
        return result.valid;
    }

    updateParameters(params) {
        const changedKeys = [];
        let hasWarnings = false;
        
        this._validationWarnings = [];
        for (const [key, value] of Object.entries(params)) {
            if (key in this.parameters) {
                const result = BuildingModel.validateParam(key, value);
                this.parameters[key] = result.value;
                changedKeys.push(key);
                if (!result.valid) {
                    this._validationWarnings.push(result.error);
                    hasWarnings = true;
                }
            }
        }
        
        if (changedKeys.length > 0) {
            this._cascade(changedKeys);
        }
        
        return { changed: changedKeys.length, warnings: this._validationWarnings };
    }

    generateFloorLayout(floorLevel) {
        const floor = this.floors[floorLevel] || this.floors[0];
        const p = this.parameters;
        const coreSize = Math.sqrt(this.floorArea * p.coreRatio);
        
        return {
            level: floorLevel,
            gridSize: p.facadeGridX,
            building: { width: p.buildingWidth, depth: p.buildingDepth },
            core: {
                width: coreSize,
                depth: coreSize,
                x: 0,
                y: 0
            },
            columns: this.generateColumnPositions(),
            circulation: {
                corridorWidth: 1.8,
                fireEscapeCount: 4,
                liftCount: Math.ceil(p.storeys / 10) + 2
            },
            restrooms: {
                male: { stalls: 6, urinals: 8, basins: 4 },
                female: { stalls: 8, basins: 6 },
                accessible: 2
            }
        };
    }

    generateColumnPositions() {
        const p = this.parameters;
        const columns = [];
        const grid = p.facadeGridX;
        
        for (let x = -p.buildingWidth/2 + grid; x < p.buildingWidth/2; x += grid) {
            for (let y = -p.buildingDepth/2 + grid; y < p.buildingDepth/2; y += grid) {
                if (Math.abs(x) > 7 && Math.abs(y) > 7) {
                    columns.push({ x, y, size: 0.6 });
                }
            }
        }
        return columns;
    }

    generateElectricalPlan(floorLevel) {
        const areaPerCircuit = 80;
        const totalArea = this.floorArea;
        const circuits = Math.ceil(totalArea / areaPerCircuit);
        
        return {
            floor: floorLevel,
            totalLoad: Math.round(totalArea * 120), // VA
            circuits: circuits,
            panels: Math.ceil(circuits / 36),
            lightingFixtures: Math.round(totalArea / 12),
            powerOutlets: Math.round(totalArea / 6),
            emergencyLights: Math.ceil(totalArea / 100),
            smokeDetectors: Math.ceil(totalArea / 50)
        };
    }

    setFloorAmenity(level, amenityType) {
        if (level < 0 || level >= this.floors.length) {
            throw new Error(`Floor level ${level} is out of range`);
        }
        
        this.floors[level].amenityType = amenityType;
        this.floors[level].type = 'AMENITY';
        this.modified = new Date();
    }
    
    clearFloorAmenity(level) {
        if (level < 0 || level >= this.floors.length) {
            throw new Error(`Floor level ${level} is out of range`);
        }
        
        this.floors[level].amenityType = null;
        this.floors[level].type = 
            level === 0 ? 'GROUND' : 
            level % this.parameters.mechanicalFloorInterval === 0 ? 'MECHANICAL' : 
            level === this.parameters.storeys ? 'ROOF' : 'TYPICAL';
        this.modified = new Date();
    }
    
    getAmenities() {
        return this.floors
            .filter(floor => floor.amenityType !== null)
            .map(floor => ({
                level: floor.level,
                type: floor.amenityType,
                elevation: floor.elevation,
                height: floor.height
            }));
    }

    getAvailableAmenityTypes() {
        return [
            'retail', 'restaurant', 'gym', 'pool', 'helipad', 'hotel', 
            'service', 'storage', 'vault', 'carpark', 'lobby', 
            'endoftrip', 'fireservices', 'penthouse', 'skydeck', 
            'observation', 'co-working', 'childcare', 'medical',
            'apartment', 'condo', 'serviced-apartment', 'student-accommodation',
            'custom'
        ];
    }
    
    setCustomAmenity(level, name, properties = {}) {
        if (level < 0 || level >= this.floors.length) {
            throw new Error(`Floor level ${level} is out of range`);
        }
        
        this.floors[level].amenityType = 'custom';
        this.floors[level].type = 'AMENITY';
        this.floors[level].customAmenity = {
            name,
            ...properties
        };
        this.modified = new Date();
    }

    calculateEmbodiedCarbon() {
        const p = this.parameters;
        
        const concreteVolume = this.grossFloorArea * 0.42;
        const rebarTonnes = this.grossFloorArea * 0.11;
        const structuralSteelTonnes = this.grossFloorArea * 0.028;
        const facadeGlassTonnes = this.facadeArea * 0.045;
        
        return {
            total: Math.round(
                (concreteVolume * 265) +
                (rebarTonnes * 1800) +
                (structuralSteelTonnes * 2100) +
                (facadeGlassTonnes * 1250)
            ),
            
            breakdown: {
                concrete: Math.round(concreteVolume * 265),
                reinforcement: Math.round(rebarTonnes * 1800),
                structuralSteel: Math.round(structuralSteelTonnes * 2100),
                facade: Math.round(facadeGlassTonnes * 1250),
                services: Math.round(this.grossFloorArea * 65),
                finishes: Math.round(this.grossFloorArea * 42)
            },
            
            intensity: Math.round(
                ((concreteVolume * 265) +
                (rebarTonnes * 1800) +
                (structuralSteelTonnes * 2100) +
                (facadeGlassTonnes * 1250)) / this.grossFloorArea
            ),
            
            materialQuantities: {
                concrete: concreteVolume.toFixed(0),
                reinforcement: rebarTonnes.toFixed(1),
                structuralSteel: structuralSteelTonnes.toFixed(1),
                glass: facadeGlassTonnes.toFixed(1)
            },
            
            comparison: {
                equivalentCars: Math.round(((concreteVolume * 265) + (rebarTonnes * 1800) + (structuralSteelTonnes * 2100) + (facadeGlassTonnes * 1250)) / 4600),
                treesEquivalent: Math.round(((concreteVolume * 265) + (rebarTonnes * 1800) + (structuralSteelTonnes * 2100) + (facadeGlassTonnes * 1250)) / 21),
                flightsLondonToNY: Math.round(((concreteVolume * 265) + (rebarTonnes * 1800) + (structuralSteelTonnes * 2100) + (facadeGlassTonnes * 1250)) / 950)
            }
        };
    }

    exportModel() {
        const carbon = this.calculateEmbodiedCarbon();
        
        return {
            id: this.id,
            parameters: this.parameters,
            totalHeight: this.totalHeight,
            grossFloorArea: this.grossFloorArea,
            netLettableArea: this.netLettableArea,
            facadeArea: this.facadeArea,
            totalWeight: this.totalWeight,
            totalCost: this.totalCost,
            embodiedCarbon: carbon,
            floors: this.floors,
            moduleManager: {
                modules: Array.from(this.moduleManager.modules.keys()),
                errors: this.moduleManager.getErrorSummary()
            },
            generated: new Date()
        };
    }
}