/**
 * Trade Pack Generator
 * Generates discipline specific work packs for each trade contractor
 */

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
            safetyRequirements: this.getSafetyRequirements(tradeCode),
            qualityChecklist: this.getQualityChecklist(tradeCode),
            
            version: 1,
            status: 'PRELIMINARY'
        };
    }

    calculateTradeQuantities(tradeCode) {
        const b = this.building;
        const quantities = {};

        switch(tradeCode) {
            case 'GROUNDWORKS':
                quantities.piles = 88;
                quantities.pileDepth = 35;
                quantities.raftSlabVolume = (b.parameters.buildingWidth * b.parameters.buildingDepth * 2.5).toFixed(0);
                quantities.excavationVolume = 12500;
                break;

            case 'STRUCTURAL':
                quantities.concreteVolume = (b.grossFloorArea * 0.25).toFixed(0);
                quantities.reinforcementTonnes = (b.grossFloorArea * 110 / 1000).toFixed(0);
                quantities.formworkArea = (b.grossFloorArea * 3.2).toFixed(0);
                quantities.columns = 36;
                quantities.coreWalls = 8;
                break;

            case 'FACADE':
                quantities.totalPanels = Math.round(b.facadeArea / (b.parameters.facadeGridX * b.parameters.facadeGridY));
                quantities.visionPanels = Math.round(quantities.totalPanels * 0.7);
                quantities.spandrelPanels = Math.round(quantities.totalPanels * 0.3);
                quantities.sealantLength = (b.totalHeight * 8 * 4).toFixed(0);
                break;

            default:
                quantities.grossFloorArea = b.grossFloorArea.toFixed(0);
                quantities.buildingHeight = b.totalHeight.toFixed(1);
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

    getSafetyRequirements(tradeCode) {
        return [
            'Daily pre-start meeting required',
            'Work at height permit mandatory',
            'Edge protection minimum 1100mm',
            'First aid officer on site at all times',
            'Suitable PPE required for all personnel'
        ];
    }

    getQualityChecklist(tradeCode) {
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
}