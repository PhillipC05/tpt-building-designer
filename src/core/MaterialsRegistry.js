/**
 * Construction Materials Database & Bill Of Quantities Generator
 * Standardised materials library, BOQ generation and cost estimation
 */

import { pricingFactors } from '../regions/index.js';

export class MaterialsRegistry {
    constructor() {
        this.materials = this.loadMaterialDatabase();
        this.pricingRegion = 'NZ';
        // A user-set factor that replaces the region's factor while set (null = use the region's)
        this.pricingFactorOverride = null;
        // User unit rates: { category: { code: rate } }. Each one replaces the reference rate for that item only
        this.rateOverrides = {};

        // Pricing factors by region come from the region catalogue (src/regions)
        this.regionPricingFactors = pricingFactors();
    }

    loadMaterialDatabase() {
        return {
            concrete: {
                'C32/40': {
                    description: '32MPa Standard Structural Concrete',
                    unit: 'm³',
                    unitWeight: 2400,
                    cost: 310,
                    carbon: 250,
                    supplier: 'All suppliers'
                },
                'C50/60': {
                    description: '50MPa High Strength Concrete',
                    unit: 'm³',
                    unitWeight: 2450,
                    cost: 385,
                    carbon: 280,
                    supplier: 'Specialist batch plants'
                },
                'C80/95': {
                    description: '80MPa High Performance Concrete',
                    unit: 'm³',
                    unitWeight: 2480,
                    cost: 495,
                    carbon: 310,
                    supplier: 'Specialist batch plants'
                }
            },
            reinforcement: {
                'D12': { description: '12mm deformed bar', unit: 'm', weightPerM: 0.888, cost: 2.85, carbon: 1.8 },
                'D16': { description: '16mm deformed bar', unit: 'm', weightPerM: 1.579, cost: 5.10, carbon: 3.2 },
                'D20': { description: '20mm deformed bar', unit: 'm', weightPerM: 2.466, cost: 7.95, carbon: 5.0 },
                'D25': { description: '25mm deformed bar', unit: 'm', weightPerM: 3.854, cost: 12.40, carbon: 7.8 },
                'D32': { description: '32mm deformed bar', unit: 'm', weightPerM: 6.313, cost: 20.30, carbon: 12.7 },
                'D40': { description: '40mm deformed bar', unit: 'm', weightPerM: 9.864, cost: 31.70, carbon: 19.9 }
            },
            steel: {
                '300PLUS': { description: 'Grade 300 structural steel', unit: 'tonne', cost: 3450, carbon: 1750 },
                '350W': { description: 'Grade 350 weathering steel', unit: 'tonne', cost: 4100, carbon: 1820 },
                'HOTDIP': { description: 'Galvanised structural steel', unit: 'tonne', cost: 4250, carbon: 1980 }
            },
            facade: {
                'IGU_10_16_8': {
                    description: 'Double glazed IGU 10T + 16Ar + 8.76Lam',
                    unit: 'm²',
                    cost: 385,
                    carbon: 65,
                    uValue: 1.1,
                    shgc: 0.28
                },
                'SPANDREL_ALU': {
                    description: 'Aluminium composite spandrel panel',
                    unit: 'm²',
                    cost: 275,
                    carbon: 42
                },
                'MULLION_180': {
                    description: '180mm curtain wall mullion',
                    unit: 'm',
                    cost: 145,
                    carbon: 8.7
                }
            },
            formwork: {
                'PLY_PANEL': { description: '17mm formply', unit: 'm²', cost: 42, reuse: 12 },
                'PROPS': { description: 'Adjustable steel props', unit: 'each', cost: 16 },
                'TIMBER_BEARERS': { description: '150x75 pine bearers', unit: 'm', cost: 8.25 }
            },
            services: {
                'DUCT_GI': { description: 'Galvanised ductwork', unit: 'm²', cost: 145 },
                'COPPER_PIPE_50': { description: '50mm copper pipe', unit: 'm', cost: 78 },
                'CABLE_4C_16MM': { description: '4 core 16mm electrical cable', unit: 'm', cost: 22.50 }
            },
            finishes: {
                'CARPET_PREM': { description: 'Premium commercial carpet', unit: 'm²', cost: 85 },
                'CEILING_TILE': { description: '600x600 acoustic ceiling', unit: 'm²', cost: 62 },
                'PARTITION_STUD': { description: '100mm stud partition', unit: 'm²', cost: 135 }
            },

            mechanical: {
                'DUCT_GI_100': { description: '100mm Galvanised Ductwork', unit: 'm²', cost: 145 },
                'DUCT_GI_500': { description: '500mm Galvanised Ductwork', unit: 'm²', cost: 185 },
                'FAN_COIL_UNIT': { description: 'Fan Coil Unit', unit: 'each', cost: 1250 },
                'CHILLER_500KW': { description: '500kW Water Chiller', unit: 'each', cost: 45000 },
                'AIR_HANDLER': { description: 'Air Handling Unit', unit: 'each', cost: 28500 },
                'INSULATION_DUCT': { description: 'Duct Insulation', unit: 'm²', cost: 32 }
            },

            electrical: {
                'CABLE_4C_16MM': { description: '4 Core 16mm Electrical Cable', unit: 'm', cost: 22.50 },
                'CABLE_3C_10MM': { description: '3 Core 10mm Electrical Cable', unit: 'm', cost: 14.80 },
                'SWITCHBOARD_MAIN': { description: 'Main Distribution Board', unit: 'each', cost: 18500 },
                'SWITCHBOARD_SUB': { description: 'Sub Distribution Board', unit: 'each', cost: 4200 },
                'LIGHT_FITTING_LED': { description: 'LED Office Light Fitting', unit: 'each', cost: 125 },
                'EMERGENCY_LIGHT': { description: 'Emergency Exit Light', unit: 'each', cost: 285 },
                'POWER_POINT': { description: 'Double Power Outlet', unit: 'each', cost: 45 }
            },

            plumbing: {
                'COPPER_PIPE_50': { description: '50mm Copper Pipe', unit: 'm', cost: 78 },
                'COPPER_PIPE_25': { description: '25mm Copper Pipe', unit: 'm', cost: 32 },
                'PVC_PIPE_100': { description: '100mm PVC Waste Pipe', unit: 'm', cost: 42 },
                'WATER_MAIN': { description: '100mm Water Main', unit: 'm', cost: 125 },
                'FIRE_HYDRANT': { description: 'Fire Hydrant Valve', unit: 'each', cost: 850 },
                'SPRINKLER_HEAD': { description: 'Concealed Sprinkler Head', unit: 'each', cost: 65 }
            },

            fireprotection: {
                'SPRINKLER_PIPE_65': { description: '65mm Sprinkler Main', unit: 'm', cost: 85 },
                'SPRINKLER_HEAD_CONCEALED': { description: 'Concealed Sprinkler Head', unit: 'each', cost: 125 },
                'FIRE_ALARM_DETECTOR': { description: 'Smoke Detector', unit: 'each', cost: 85 },
                'FIRE_PANEL': { description: 'Fire Alarm Control Panel', unit: 'each', cost: 12500 },
                'FIRE_HOSE_REEL': { description: 'Fire Hose Reel', unit: 'each', cost: 650 },
                'EXTINGUISHER_CABINET': { description: 'Fire Extinguisher Cabinet', unit: 'each', cost: 325 }
            },

            lifts: {
                'PASSENGER_LIFT_1600': { description: '1600kg Passenger Lift', unit: 'each', cost: 125000 },
                'SERVICE_LIFT_2000': { description: '2000kg Service Lift', unit: 'each', cost: 85000 },
                'LIFT_GUIDE_RAIL': { description: 'Lift Guide Rail', unit: 'm', cost: 285 },
                'LIFT_DOOR': { description: 'Lift Landing Door', unit: 'each', cost: 3500 }
            },
            
            foundations: {
                'PILE_600': { description: '600mm Diameter Bored Pile', unit: 'm', cost: 1150, carbon: 1250 },
                'PILE_750': { description: '750mm Diameter Bored Pile', unit: 'm', cost: 1750, carbon: 1850 },
                'PILE_CAP': { description: 'Reinforced Pile Cap', unit: 'each', cost: 3200 },
                'EXCAVATION': { description: 'Bulk Excavation', unit: 'm³', cost: 45 },
                'DEWATERING': { description: 'Ground Dewatering System', unit: 'week', cost: 12500 },
                'SHOTCRETE': { description: 'Shotcrete Retaining Wall', unit: 'm²', cost: 185 }
            },
            
            earthworks: {
                'SITE_CLEAR': { description: 'Site Clearance & Topsoil Strip', unit: 'm²', cost: 12 },
                'CUT_FILL': { description: 'Cut & Fill Earthworks', unit: 'm³', cost: 18 },
                'COMPACTION': { description: 'Mass Fill Compaction', unit: 'm²', cost: 28 },
                'GEOTEXTILE': { description: 'Reinforcement Geotextile', unit: 'm²', cost: 32 }
            },
            
            roofing: {
                'MEMBRANE_TPO': { description: 'TPO Waterproof Membrane', unit: 'm²', cost: 175 },
                'INSULATION_ROOF': { description: '150mm Polyiso Roof Insulation', unit: 'm²', cost: 95 },
                'FLASHINGS': { description: 'Custom Aluminium Flashings', unit: 'm', cost: 225 },
                'DRAINS': { description: 'Roof Drain Outlets', unit: 'each', cost: 850 },
                'RAILING': { description: 'Safety Railing System', unit: 'm', cost: 375 }
            },
            
            waterproofing: {
                'MEMBRANE_BASMENT': { description: 'Basement Tanking Membrane', unit: 'm²', cost: 285 },
                'WATERSTOP': { description: 'PVC Waterstop', unit: 'm', cost: 85 },
                'DRAINAGE_BOARD': { description: 'Drainage Cavity Board', unit: 'm²', cost: 72 },
                'INJECTION_GROUT': { description: 'Injection Grouting', unit: 'm', cost: 450 }
            },
            
            siteestablishment: {
                'SITE_OFFICE': { description: 'Site Office Accommodation', unit: 'week', cost: 1250 },
                'TOILETS': { description: 'Site Ablution Facilities', unit: 'week', cost: 650 },
                'FENCING': { description: 'Security Perimeter Fencing', unit: 'm', cost: 185 },
                'SIGNAGE': { description: 'Site Signage & Safety', unit: 'lump', cost: 3500 },
                'UTILITY_CONN': { description: 'Temporary Utility Connections', unit: 'lump', cost: 12500 }
            },
            
            commissioning: {
                'HVAC_COMM': { description: 'HVAC System Commissioning', unit: 'lump', cost: 25000 },
                'ELEC_COMM': { description: 'Electrical System Commissioning', unit: 'lump', cost: 18500 },
                'FIRE_COMM': { description: 'Fire System Commissioning', unit: 'lump', cost: 12500 },
                'LIFT_COMM': { description: 'Lift Commissioning', unit: 'lump', cost: 35000 },
                'HANDOVER': { description: 'Project Handover Documentation', unit: 'lump', cost: 8500 }
            },
            
            professionalservices: {
                'ARCHITECT': { description: 'Architectural Design Fees', unit: '%', cost: 4.2 },
                'STRUCTENG': { description: 'Structural Engineering', unit: '%', cost: 2.8 },
                'SERVICESENG': { description: 'Building Services Engineering', unit: '%', cost: 2.5 },
                'QUANTITY': { description: 'Quantity Surveying', unit: '%', cost: 1.2 },
                'PROJECTMAN': { description: 'Project Management', unit: '%', cost: 3.5 },
                'INSPECTIONS': { description: 'Testing & Inspections', unit: '%', cost: 0.8 }
            },

            plant: {
                'CRANE_60TM': { description: '60 tonne metre Tower Crane', unit: 'week', cost: 3250 },
                'CRANE_120TM': { description: '120 tonne metre Tower Crane', unit: 'week', cost: 6850 },
                'HOIST_PASSENGER': { description: 'Passenger & Material Hoist', unit: 'week', cost: 2150 },
                'CONCRETE_PUMP_32M': { description: '32m Concrete Pump', unit: 'day', cost: 1850 },
                'EXCAVATOR_20T': { description: '20 tonne Excavator', unit: 'hour', cost: 185 },
                'SCAFFOLD_PERIMETER': { description: 'Perimeter Scaffolding', unit: 'm', cost: 285 },
                'GENERATOR_100KVA': { description: '100kVA Site Generator', unit: 'week', cost: 850 },
                'COMPRESSOR_185CFM': { description: '185cfm Air Compressor', unit: 'week', cost: 320 }
            },

            labour: {
                'CARPENTER': { description: 'Carpenter / Formworker', unit: 'hour', cost: 52.50 },
                'STEELFIXER': { description: 'Reinforcement Steel Fixer', unit: 'hour', cost: 58.00 },
                'CONCRETER': { description: 'Concrete Placer', unit: 'hour', cost: 54.50 },
                'CRANE_OPERATOR': { description: 'Tower Crane Operator', unit: 'hour', cost: 62.00 },
                'RIGGER': { description: 'Rigger / Dogman', unit: 'hour', cost: 56.00 },
                'SCAFFOLDER': { description: 'Scaffolder', unit: 'hour', cost: 59.00 },
                'PLUMBER': { description: 'Plumber', unit: 'hour', cost: 65.00 },
                'ELECTRICIAN': { description: 'Electrician', unit: 'hour', cost: 68.00 },
                'HVAC_TECH': { description: 'HVAC Technician', unit: 'hour', cost: 67.00 },
                'FIRE_TECH': { description: 'Fire Protection Technician', unit: 'hour', cost: 64.00 },
                'GENERAL_LABOUR': { description: 'General Labourer', unit: 'hour', cost: 38.00 },
                'FOREMAN': { description: 'Site Foreman', unit: 'hour', cost: 72.00 },
                'SITE_MANAGER': { description: 'Site Manager', unit: 'hour', cost: 95.00 }
            },

            preliminaries: {
                'SITE_SUPERVISION': { description: 'Site Supervision', unit: 'week', cost: 8500 },
                'SAFETY_OFFICER': { description: 'Site Safety Officer', unit: 'week', cost: 3200 },
                'INSURANCE_CONTRACTORS': { description: 'Contractors All Risk', unit: '%', cost: 0.35 },
                'INSURANCE_PUBLIC': { description: 'Public Liability', unit: '%', cost: 0.15 },
                'PERFORMANCE_BOND': { description: 'Performance Bond', unit: '%', cost: 1.25 },
                'PRELIM_OVERHEAD': { description: 'Head Office Overhead', unit: '%', cost: 4.5 },
                'PROFIT_MARGIN': { description: 'Profit Margin', unit: '%', cost: 7.5 },
                'CONTINGENCY': { description: 'Design Contingency', unit: '%', cost: 5.0 }
            }
        };
    }

    getMaterial(category, code) {
        if (!this.materials[category]) return null;
        return this.materials[category][code];
    }

    setRegion(regionCode) {
        this.pricingRegion = regionCode;
    }
    
    getRegionFactor() {
        return this.pricingFactorOverride ?? (this.regionPricingFactors[this.pricingRegion] || 1.0);
    }

    /** Replace the user's unit rates. Non-plain input is treated as no overrides. */
    setRateOverrides(overrides) {
        this.rateOverrides = overrides && typeof overrides === 'object' && !Array.isArray(overrides) ? overrides : {};
    }

    /** The unit rate used for an item: the user's rate when one is set, otherwise the reference rate. */
    getRate(category, code) {
        const override = this.rateOverrides?.[category]?.[code];
        if (override !== undefined) return override;
        return this.getMaterial(category, code)?.cost;
    }

    /** Every priced item with its reference rate, for the rates editor. Preliminaries percentages are included. */
    listRates() {
        const rows = [];
        for (const [category, items] of Object.entries(this.materials)) {
            for (const [code, m] of Object.entries(items)) {
                rows.push({ category, code, description: m.description, unit: m.unit, defaultRate: m.cost });
            }
        }
        return rows;
    }

    /**
     * Check a rates object of the form { category: { code: rate } }. Only known items with a positive
     * finite rate are kept. Returns { rates, errors }; errors are human-readable messages.
     */
    validateRateOverrides(input) {
        const rates = {};
        const errors = [];
        if (input === undefined || input === null) return { rates, errors };
        if (typeof input !== 'object' || Array.isArray(input)) {
            return { rates, errors: ['rates must be an object of category → code → rate'] };
        }
        for (const [category, items] of Object.entries(input)) {
            if (!this.materials[category]) { errors.push(`unknown category "${category}"`); continue; }
            if (!items || typeof items !== 'object' || Array.isArray(items)) {
                errors.push(`${category} must be an object of code → rate`);
                continue;
            }
            for (const [code, rate] of Object.entries(items)) {
                if (!this.materials[category][code]) { errors.push(`unknown item ${category}/${code}`); continue; }
                if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
                    errors.push(`${category}/${code}: rate must be a positive number`);
                    continue;
                }
                (rates[category] ??= {})[code] = rate;
            }
        }
        return { rates, errors };
    }

    calculateLineItem(category, code, quantity) {
        const material = this.getMaterial(category, code);
        if (!material) return null;

        const regionFactor = this.getRegionFactor();
        const rate = this.getRate(category, code);

        return {
            category,
            code,
            description: material.description,
            quantity,
            unit: material.unit,
            unitCost: Math.round(rate * regionFactor * 100) / 100,
            totalCost: Math.round(quantity * rate * regionFactor * 100) / 100,
            unitWeight: material.unitWeight || 0,
            totalWeight: quantity * (material.unitWeight || 0),
            carbon: quantity * (material.carbon || 0),
            regionFactor
        };
    }

    generateBOQ(buildingModel) {
        const b = buildingModel;
        const boq = [];

        // Structural Concrete
        boq.push(this.calculateLineItem('concrete', 'C80/95', b.grossFloorArea * 0.04));
        boq.push(this.calculateLineItem('concrete', 'C50/60', b.grossFloorArea * 0.11));
        boq.push(this.calculateLineItem('concrete', 'C32/40', b.grossFloorArea * 0.10));

        // Reinforcement
        boq.push(this.calculateLineItem('reinforcement', 'D32', b.grossFloorArea * 2.2));
        boq.push(this.calculateLineItem('reinforcement', 'D25', b.grossFloorArea * 5.8));
        boq.push(this.calculateLineItem('reinforcement', 'D20', b.grossFloorArea * 8.4));
        boq.push(this.calculateLineItem('reinforcement', 'D16', b.grossFloorArea * 12.6));

        // Facade
        boq.push(this.calculateLineItem('facade', 'IGU_10_16_8', b.facadeArea * 0.65));
        boq.push(this.calculateLineItem('facade', 'SPANDREL_ALU', b.facadeArea * 0.35));
        boq.push(this.calculateLineItem('facade', 'MULLION_180', b.totalHeight * 48));

        // Structural Steel
        boq.push(this.calculateLineItem('steel', '300PLUS', b.grossFloorArea * 0.025));

        // Foundations & Piling
        const foundationLoad = b.totalWeight / 9.81;
        const pileCount = Math.ceil(foundationLoad / 1200); // 1200kN per pile
        boq.push(this.calculateLineItem('foundations', 'PILE_600', pileCount * 22)); // 22m average depth
        boq.push(this.calculateLineItem('foundations', 'PILE_CAP', pileCount));
        boq.push(this.calculateLineItem('foundations', 'EXCAVATION', b.floorArea * 4));
        boq.push(this.calculateLineItem('foundations', 'SHOTCRETE', b.totalHeight * 1.8));
        
        // Earthworks
        boq.push(this.calculateLineItem('earthworks', 'SITE_CLEAR', b.floorArea * 2.5));
        boq.push(this.calculateLineItem('earthworks', 'CUT_FILL', b.floorArea * 2.2));
        boq.push(this.calculateLineItem('earthworks', 'COMPACTION', b.floorArea));
        
        // Roofing
        boq.push(this.calculateLineItem('roofing', 'MEMBRANE_TPO', b.floorArea));
        boq.push(this.calculateLineItem('roofing', 'INSULATION_ROOF', b.floorArea));
        boq.push(this.calculateLineItem('roofing', 'FLASHINGS', (b.parameters.buildingWidth + b.parameters.buildingDepth) * 2));
        boq.push(this.calculateLineItem('roofing', 'DRAINS', Math.ceil(b.floorArea / 250)));
        
        // Waterproofing
        boq.push(this.calculateLineItem('waterproofing', 'MEMBRANE_BASMENT', b.floorArea * 1.5));

        // Mechanical Services
        boq.push(this.calculateLineItem('mechanical', 'DUCT_GI_500', b.grossFloorArea * 0.28));
        boq.push(this.calculateLineItem('mechanical', 'DUCT_GI_100', b.grossFloorArea * 0.15));
        boq.push(this.calculateLineItem('mechanical', 'FAN_COIL_UNIT', Math.ceil(b.grossFloorArea / 250)));
        boq.push(this.calculateLineItem('mechanical', 'CHILLER_500KW', Math.ceil(b.grossFloorArea / 12000)));
        boq.push(this.calculateLineItem('mechanical', 'AIR_HANDLER', Math.ceil(b.parameters.storeys / 6)));
        boq.push(this.calculateLineItem('mechanical', 'INSULATION_DUCT', b.grossFloorArea * 0.4));

        // Electrical Services
        boq.push(this.calculateLineItem('electrical', 'CABLE_4C_16MM', b.grossFloorArea * 0.8));
        boq.push(this.calculateLineItem('electrical', 'CABLE_3C_10MM', b.grossFloorArea * 2.2));
        boq.push(this.calculateLineItem('electrical', 'SWITCHBOARD_MAIN', 1));
        boq.push(this.calculateLineItem('electrical', 'SWITCHBOARD_SUB', Math.ceil(b.parameters.storeys / 4)));
        boq.push(this.calculateLineItem('electrical', 'LIGHT_FITTING_LED', Math.ceil(b.grossFloorArea * 0.12)));
        boq.push(this.calculateLineItem('electrical', 'EMERGENCY_LIGHT', b.parameters.storeys * 8));
        boq.push(this.calculateLineItem('electrical', 'POWER_POINT', Math.ceil(b.grossFloorArea * 0.08)));

        // Plumbing Services
        boq.push(this.calculateLineItem('plumbing', 'COPPER_PIPE_50', b.grossFloorArea * 0.08));
        boq.push(this.calculateLineItem('plumbing', 'COPPER_PIPE_25', b.grossFloorArea * 0.25));
        boq.push(this.calculateLineItem('plumbing', 'PVC_PIPE_100', b.grossFloorArea * 0.1));
        boq.push(this.calculateLineItem('plumbing', 'WATER_MAIN', 65));
        boq.push(this.calculateLineItem('plumbing', 'FIRE_HYDRANT', b.parameters.storeys * 4));
        boq.push(this.calculateLineItem('plumbing', 'SPRINKLER_HEAD', Math.ceil(b.grossFloorArea * 0.08)));

        // Internal Finishes / Fitout
        boq.push(this.calculateLineItem('finishes', 'CARPET_PREM', b.grossFloorArea * 0.65));
        boq.push(this.calculateLineItem('finishes', 'CEILING_TILE', b.grossFloorArea * 0.85));
        boq.push(this.calculateLineItem('finishes', 'PARTITION_STUD', b.grossFloorArea * 1.2));

        // Fire Protection
        boq.push(this.calculateLineItem('fireprotection', 'SPRINKLER_PIPE_65', b.grossFloorArea * 0.12));
        boq.push(this.calculateLineItem('fireprotection', 'SPRINKLER_HEAD_CONCEALED', Math.ceil(b.grossFloorArea * 0.07)));
        boq.push(this.calculateLineItem('fireprotection', 'FIRE_ALARM_DETECTOR', Math.ceil(b.grossFloorArea * 0.025)));
        boq.push(this.calculateLineItem('fireprotection', 'FIRE_PANEL', 1));
        boq.push(this.calculateLineItem('fireprotection', 'FIRE_HOSE_REEL', b.parameters.storeys * 3));
        boq.push(this.calculateLineItem('fireprotection', 'EXTINGUISHER_CABINET', b.parameters.storeys * 2));

        // Lifts
        boq.push(this.calculateLineItem('lifts', 'PASSENGER_LIFT_1600', Math.ceil(b.grossFloorArea / 12000)));
        boq.push(this.calculateLineItem('lifts', 'SERVICE_LIFT_2000', Math.ceil(b.grossFloorArea / 20000)));
        boq.push(this.calculateLineItem('lifts', 'LIFT_GUIDE_RAIL', b.totalHeight * (Math.ceil(b.grossFloorArea / 12000) + Math.ceil(b.grossFloorArea / 20000))));
        boq.push(this.calculateLineItem('lifts', 'LIFT_DOOR', b.parameters.storeys * (Math.ceil(b.grossFloorArea / 12000) + Math.ceil(b.grossFloorArea / 20000))));
        
        // Site Establishment (24 month project for 60 storey)
        const projectDuration = Math.ceil(b.parameters.storeys * 0.4); // months
        boq.push(this.calculateLineItem('siteestablishment', 'SITE_OFFICE', projectDuration / 4.345));
        boq.push(this.calculateLineItem('siteestablishment', 'TOILETS', projectDuration / 4.345));
        boq.push(this.calculateLineItem('siteestablishment', 'FENCING', (b.parameters.buildingWidth + b.parameters.buildingDepth) * 2 + 100));
        boq.push(this.calculateLineItem('siteestablishment', 'SIGNAGE', 1));
        boq.push(this.calculateLineItem('siteestablishment', 'UTILITY_CONN', 1));
        
        // Commissioning
        boq.push(this.calculateLineItem('commissioning', 'HVAC_COMM', 1));
        boq.push(this.calculateLineItem('commissioning', 'ELEC_COMM', 1));
        boq.push(this.calculateLineItem('commissioning', 'FIRE_COMM', 1));
        boq.push(this.calculateLineItem('commissioning', 'LIFT_COMM', 1));
        boq.push(this.calculateLineItem('commissioning', 'HANDOVER', 1));

        // Plant & Equipment
        const projectDurationWeeks = Math.ceil(b.parameters.storeys * 1.2) + 16;
        boq.push(this.calculateLineItem('plant', 'CRANE_120TM', projectDurationWeeks));
        boq.push(this.calculateLineItem('plant', 'HOIST_PASSENGER', projectDurationWeeks));
        boq.push(this.calculateLineItem('plant', 'GENERATOR_100KVA', projectDurationWeeks));
        boq.push(this.calculateLineItem('plant', 'COMPRESSOR_185CFM', projectDurationWeeks * 0.75));

        // Site Supervision & Labour Overheads
        boq.push(this.calculateLineItem('preliminaries', 'SITE_SUPERVISION', projectDurationWeeks));
        boq.push(this.calculateLineItem('preliminaries', 'SAFETY_OFFICER', projectDurationWeeks));

        // Summary
        const subtotal = boq.reduce((sum, item) => sum + item.totalCost, 0);
        const totalWeight = boq.reduce((sum, item) => sum + item.totalWeight, 0);
        const totalCarbon = boq.reduce((sum, item) => sum + item.carbon, 0);

        // Apply percentage based preliminaries
        const pct = code => this.getRate('preliminaries', code);
        const insurance = subtotal * (pct('INSURANCE_CONTRACTORS') + pct('INSURANCE_PUBLIC')) / 100;
        const bond = subtotal * pct('PERFORMANCE_BOND') / 100;
        const overhead = subtotal * pct('PRELIM_OVERHEAD') / 100;
        const profit = subtotal * pct('PROFIT_MARGIN') / 100;
        const contingency = subtotal * pct('CONTINGENCY') / 100;

        const totalCost = subtotal + insurance + bond + overhead + profit + contingency;

        return {
            lineItems: boq,
            summary: {
                subtotal,
                insurance,
                bond,
                overhead,
                profit,
                contingency,
                totalCost,
                totalWeight,
                totalCarbon,
                costPerM2: totalCost / b.grossFloorArea,
                projectDurationWeeks,
                grossMargin: profit / totalCost
            },
            generated: new Date(),
            region: this.pricingRegion
        };
    }

    generatePurchaseOrder(category, code, quantity, projectId) {
        const material = this.getMaterial(category, code);

        return {
            poNumber: `PO-${projectId}-${Date.now()}`,
            date: new Date(),
            item: `${category}/${code}`,
            description: material.description,
            quantity,
            unit: material.unit,
            unitPrice: this.getRate(category, code),
            total: quantity * this.getRate(category, code),
            delivery: 'Lay down area',
            status: 'DRAFT'
        };
    }

    getScheduledMaterials(buildingModel) {
        const boq = this.generateBOQ(buildingModel);
        return boq.lineItems.map(item => ({
            code: `${item.category}/${item.code}`,
            description: item.description,
            spec: `${item.category.toUpperCase()} ${item.code}`,
            quantity: Math.ceil(item.quantity * 1.05), // 5% contingency
            unit: item.unit,
            stage: item.category === 'concrete' || item.category === 'reinforcement' ? 'Stage 1' :
                   item.category === 'facade' ? 'Stage 3' : 'Stage 2',
            supplier: this.getMaterial(item.category, item.code)?.supplier || 'TBA'
        }));
    }

    generateTradeSpecificBOQ(buildingModel, tradeType) {
        const fullBoq = this.generateBOQ(buildingModel);
        const tradeCategories = {
            'STRUCTURAL': ['concrete', 'reinforcement', 'formwork'],
            'STEEL': ['steel'],
            'FACADE': ['facade'],
            'MECHANICAL': ['mechanical', 'services'],
            'ELECTRICAL': ['electrical', 'services'],
            'PLUMBING': ['plumbing', 'services'],
            'FIRE': ['fireprotection', 'services'],
            'LIFTS': ['lifts', 'steel'],
            'FINISHES': ['finishes'],
            'GROUNDWORKS': ['foundations', 'concrete', 'earthworks', 'formwork'],
            'ROOFING': ['roofing', 'waterproofing'],
            'SITEESTABLISHMENT': ['siteestablishment'],
            'SITEWORKS': ['earthworks', 'siteestablishment'],
            'COMMISSIONING': ['commissioning'],
            'PROFESSIONALSERVICES': ['professionalservices']
        };

        const categories = tradeCategories[tradeType] || [];
        
        return {
            lineItems: fullBoq.lineItems.filter(item => categories.includes(item.category)),
            summary: fullBoq.summary,
            trade: tradeType
        };
    }
}

export default new MaterialsRegistry();
