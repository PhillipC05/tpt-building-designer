/**
 * Construction Materials Database & Bill Of Quantities Generator
 * Standardised materials library, BOQ generation and cost estimation
 */

export class MaterialsRegistry {
    constructor() {
        this.materials = this.loadMaterialDatabase();
        this.pricingRegion = 'NZ';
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
            }
        };
    }

    getMaterial(category, code) {
        if (!this.materials[category]) return null;
        return this.materials[category][code];
    }

    calculateLineItem(category, code, quantity) {
        const material = this.getMaterial(category, code);
        if (!material) return null;

        return {
            category,
            code,
            description: material.description,
            quantity,
            unit: material.unit,
            unitCost: material.cost,
            totalCost: quantity * material.cost,
            unitWeight: material.unitWeight || 0,
            totalWeight: quantity * (material.unitWeight || 0),
            carbon: quantity * (material.carbon || 0)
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

        // Summary
        const totalCost = boq.reduce((sum, item) => sum + item.totalCost, 0);
        const totalWeight = boq.reduce((sum, item) => sum + item.totalWeight, 0);
        const totalCarbon = boq.reduce((sum, item) => sum + item.carbon, 0);

        return {
            lineItems: boq,
            summary: {
                totalCost,
                totalWeight,
                totalCarbon,
                costPerM2: totalCost / b.grossFloorArea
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
            unitPrice: material.cost,
            total: quantity * material.cost,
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
}

export default new MaterialsRegistry();