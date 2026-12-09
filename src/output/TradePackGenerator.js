/**
 * Trade Pack Generator
 * Generates discipline specific work packs for each trade contractor
 */

import SubcontractorTenderEngine from '../modules/SubcontractorTenderEngine.js';

export class TradePackGenerator {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.trades = this.defineTradeScopes();
    }

    defineTradeScopes() {
        return {
            'GROUNDWORKS': {
                name: 'Groundworks & Foundations',
                contractor: 'Civil Contractor',
                scope: 'Piling, raft slab, basement construction, site drainage',
                deliverables: ['Piling Schedule', 'Reinforcement Schedule', 'Concrete Volumes', 'Site Setout']
            },
            'STRUCTURAL': {
                name: 'Concrete Structure',
                contractor: 'Formwork Contractor',
                scope: 'Core walls, columns, floor slabs, staircases, precast elements',
                deliverables: ['Formwork Schedule', 'Reinforcement Drawings', 'Pour Sequences', 'Crane Lifts']
            },
            'STEEL': {
                name: 'Structural Steel',
                contractor: 'Steel Fabricator',
                scope: 'Steel columns, beams, bracing, connection design',
                deliverables: ['Fabrication Drawings', 'Erection Sequence', 'Bolt Schedule', 'Welding Procedures']
            },
            'FACADE': {
                name: 'Building Envelope',
                contractor: 'Facade Subcontractor',
                scope: 'Curtain wall, windows, cladding, waterproofing, sunshades',
                deliverables: ['Panel Schedule', 'Installation Sequence', 'Sealant Schedule', 'Testing Requirements']
            },
            'MECHANICAL': {
                name: 'Mechanical Services',
                contractor: 'HVAC Contractor',
                scope: 'Air conditioning, ventilation, exhaust, smoke management',
                deliverables: ['Ductwork Layout', 'Equipment Schedule', 'Balancing Requirements', 'Commissioning']
            },
            'ELECTRICAL': {
                name: 'Electrical Services',
                contractor: 'Electrical Contractor',
                scope: 'Main power, distribution, lighting, emergency systems, comms',
                deliverables: ['Cable Schedule', 'Switchboard Layout', 'Lighting Layout', 'Testing Procedures']
            },
            'PLUMBING': {
                name: 'Hydraulic Services',
                contractor: 'Plumbing Contractor',
                scope: 'Cold water, hot water, waste, drainage, fire services',
                deliverables: ['Pipe Routing', 'Fixture Schedule', 'Pressure Testing', 'Backflow Prevention']
            },
            'FINISHES': {
                name: 'Internal Finishes',
                contractor: 'Interior Fitout',
                scope: 'Walls, ceilings, floors, joinery, painting',
                deliverables: ['Finishes Schedule', 'Sample Boards', 'Installation Details', 'Quality Standards']
            }
        };
    }

    generatePack(tradeCode) {
        const trade = this.trades[tradeCode];
        if (!trade) throw new Error(`Unknown trade: ${tradeCode}`);

        return {
            tradeCode,
            ...trade,
            buildingId: this.building.id,
            generated: new Date(),
            projectName: 'TPT Skyscraper',
            location: 'Auckland CBD',
            
            quantities: this.calculateTradeQuantities(tradeCode),
            floorBreakdown: this.generateFloorBreakdown(tradeCode),
            programme: {
                startWeek: this.getTradeOffset(tradeCode),
                totalDurationWeeks: Math.ceil(this.building.parameters.storeys * 1.2) + 4
            },
            // Preliminary bar schedule for concrete trades (needs StructuralEngine attached)
            rebarSchedule: this.getRebarScheduleForTrade(tradeCode),
            safetyRequirements: this.getSafetyRequirements(tradeCode),
            qualityChecklist: this.getQualityChecklist(tradeCode),
            
            version: 1,
            status: 'PRELIMINARY'
        };
    }

    /**
     * Bar schedule scoped to the trade: STRUCTURAL gets the full superstructure
     * schedule; GROUNDWORKS gets only raft and pile bars. Other trades get null.
     */
    getRebarScheduleForTrade(tradeCode) {
        if (tradeCode !== 'STRUCTURAL' && tradeCode !== 'GROUNDWORKS') return undefined;
        const full = this.building.structural?.generateRebarSchedule?.();
        if (!full) return null;
        if (tradeCode === 'STRUCTURAL') return full;

        const groundElements = ['Raft slab', 'Bored piles'];
        const bars = full.bars.filter(b => groundElements.includes(b.element));
        const totalKg = bars.reduce((sum, b) => sum + b.massKg, 0);
        const wasteTotal = Math.round(totalKg * full.wasteFactor);
        return {
            ...full,
            bars,
            summary: { totalKg: wasteTotal, totalTonnes: Math.round(wasteTotal / 100) / 10 }
        };
    }

    calculateTradeQuantities(tradeCode) {
        const b = this.building;
        const quantities = {};

        switch(tradeCode) {
            case 'GROUNDWORKS':
                quantities.piles = Math.round(b.parameters.buildingWidth / 3) * Math.round(b.parameters.buildingDepth / 3);
                quantities.pileDepth = Math.max(35, b.totalHeight * 0.15);
                quantities.raftSlabVolume = Math.round(b.parameters.buildingWidth * b.parameters.buildingDepth * 2.5);
                quantities.excavationVolume = Math.round(b.parameters.buildingWidth * b.parameters.buildingDepth * 7);
                quantities.reinforcementTonnes = Math.round(quantities.raftSlabVolume * 120 / 1000);
                break;

            case 'STRUCTURAL':
                quantities.concreteVolume = Math.round(b.grossFloorArea * 0.25);
                quantities.reinforcementTonnes = Math.round(b.grossFloorArea * 110 / 1000);
                quantities.formworkArea = Math.round(b.grossFloorArea * 3.2);
                quantities.columns = Math.round(b.parameters.buildingWidth / 4.2) * Math.round(b.parameters.buildingDepth / 4.2);
                quantities.coreWalls = 8;
                quantities.pourVolume = Math.round(b.parameters.buildingWidth * b.parameters.buildingDepth * 0.4);
                break;

            case 'STEEL':
                quantities.steelBeams = b.parameters.storeys * 24;
                quantities.steelColumns = 16;
                quantities.totalSteelTonnes = Math.round(b.grossFloorArea * 65 / 1000);
                quantities.boltCount = quantities.steelBeams * 12;
                quantities.weldLength = Math.round(b.grossFloorArea * 0.8);
                break;

            case 'FACADE': {
                const gridWidth = b.facade?.grid?.moduleWidth || b.parameters.facadeGridX || 4.2;
                const gridHeight = b.facade?.grid?.moduleHeight || b.parameters.facadeGridY || 3.9;

                quantities.totalPanels = Math.round(b.facadeArea / (gridWidth * gridHeight));
                quantities.visionPanels = Math.round(quantities.totalPanels * 0.7);
                quantities.spandrelPanels = Math.round(quantities.totalPanels * 0.3);
                quantities.sealantLength = Math.round(b.totalHeight * 8 * 4);
                quantities.glassArea = Math.round(b.facadeArea * 0.7);
                quantities.aluminiumWeight = Math.round(quantities.totalPanels * 45);
                break;
            }

            case 'MECHANICAL':
                quantities.ductworkArea = Math.round(b.grossFloorArea * 0.35);
                quantities.insulationArea = Math.round(quantities.ductworkArea * 1.1);
                quantities.chillerCapacity = Math.round(b.grossFloorArea * 90);
                quantities.airChangesPerHour = 6;
                quantities.fanUnits = Math.round(b.parameters.storeys * 1.5);
                break;

            case 'ELECTRICAL':
                quantities.cableLength = Math.round(b.grossFloorArea * 45);
                quantities.switchboards = b.parameters.storeys + 2;
                quantities.lightingFixtures = Math.round(b.grossFloorArea * 0.12);
                quantities.powerPoints = Math.round(b.grossFloorArea * 0.08);
                quantities.emergencyLights = Math.round(b.parameters.storeys * 8);
                break;

            case 'PLUMBING':
                quantities.pipeLength = Math.round(b.grossFloorArea * 12);
                quantities.fixtureCount = Math.round(b.grossFloorArea / 80);
                quantities.valveCount = Math.round(b.parameters.storeys * 6);
                quantities.drainageRuns = b.parameters.storeys * 4;
                quantities.fireSprinklers = Math.round(b.grossFloorArea * 0.08);
                break;

            case 'FINISHES':
                quantities.wallArea = Math.round(b.grossFloorArea * 2.4);
                quantities.ceilingArea = Math.round(b.grossFloorArea * 0.9);
                quantities.floorArea = Math.round(b.grossFloorArea * 0.85);
                quantities.doorCount = Math.round(b.parameters.storeys * 12);
                quantities.joineryUnits = Math.round(b.parameters.storeys * 8);
                break;

            default:
                quantities.grossFloorArea = Math.round(b.grossFloorArea);
                quantities.buildingHeight = Math.round(b.totalHeight * 10) / 10;
                quantities.storeys = b.parameters.storeys;
        }

        return quantities;
    }

    generateFloorBreakdown(tradeCode) {
        return this.building.floors.map(floor => ({
            level: floor.level,
            elevation: floor.elevation,
            type: floor.type,
            startWeek: Math.ceil(floor.level * 1.2) + (this.getTradeOffset(tradeCode)),
            durationDays: this.getTradeDuration(tradeCode, floor.type)
        }));
    }

    getTradeOffset(tradeCode) {
        const offsets = {
            'GROUNDWORKS': 0,
            'STRUCTURAL': 8,
            'STEEL': 12,
            'FACADE': 20,
            'MECHANICAL': 28,
            'ELECTRICAL': 30,
            'PLUMBING': 29,
            'FINISHES': 38
        };
        return offsets[tradeCode] || 0;
    }

    getTradeDuration(tradeCode, floorType) {
        const durations = {
            'GROUND': 12,
            'TYPICAL': 5,
            'MECHANICAL': 8,
            'ROOF': 10
        };
        return durations[floorType] || 5;
    }

    getSafetyRequirements(_tradeCode) {
        return [
            'Daily pre-start meeting required',
            'Work at height permit mandatory',
            'Edge protection minimum 1100mm',
            'First aid officer on site at all times',
            'Suitable PPE required for all personnel'
        ];
    }

    getQualityChecklist(_tradeCode) {
        return [
            'Pre-installation inspection signoff',
            'In progress inspection at 50% complete',
            'Final completion inspection',
            'Photographic record required',
            'Handover documentation submitted'
        ];
    }

    generateAllPacks() {
        const packs = {};
        Object.keys(this.trades).forEach(code => {
            packs[code] = this.generatePack(code);
        });
        return packs;
    }

    generateTenderHTML(tradeCode, projectMeta = {}) {
        const engine = new SubcontractorTenderEngine(this.building);
        return engine.generateTenderHTML(tradeCode, projectMeta);
    }

    compareTenderReturns(tenderReturnObjects) {
        const engine = new SubcontractorTenderEngine(this.building);
        return engine.compareTenderReturns(tenderReturnObjects);
    }
}