/**
 * TPT Building Designer - Element Level Quantity Takeoff
 * Detailed element-by-element material and quantity measurement module
 */

export class ElementQuantityTakeoff {

    static generateDetailedTakeoff(building) {
        const p = building.parameters;
        const takeoff = [];

        // Structural Elements
        takeoff.push({
            category: 'STRUCTURAL',
            element: 'Foundations',
            description: 'Raft foundation slab',
            quantity: p.buildingWidth * p.buildingDepth * 1.2,
            unit: 'm³',
            material: 'Concrete C30/37',
            carbonPerUnit: 320,
            costPerUnit: 265
        });

        takeoff.push({
            category: 'STRUCTURAL',
            element: 'Piling',
            description: '600mm diameter bored piles',
            quantity: Math.ceil(p.buildingWidth * p.buildingDepth / 36) * 18,
            unit: 'm',
            material: 'Reinforced Concrete',
            carbonPerUnit: 1250,
            costPerUnit: 1150
        });

        takeoff.push({
            category: 'STRUCTURAL',
            element: 'Ground Beams',
            description: 'Pile cap ground beams',
            quantity: (p.buildingWidth + p.buildingDepth) * 2 * 0.6 * 0.9,
            unit: 'm³',
            material: 'Concrete C25/30',
            carbonPerUnit: 310,
            costPerUnit: 250
        });

        // Floor Slabs
        takeoff.push({
            category: 'STRUCTURAL',
            element: 'Floor Slabs',
            description: 'Reinforced concrete floor slabs',
            quantity: p.buildingWidth * p.buildingDepth * 0.3 * p.numberOfFloors,
            unit: 'm³',
            material: 'Concrete C25/30',
            carbonPerUnit: 310,
            costPerUnit: 240
        });

        // Vertical Structure
        takeoff.push({
            category: 'STRUCTURAL',
            element: 'Columns',
            description: '450x450mm rectangular columns',
            quantity: Math.ceil(p.buildingWidth * p.buildingDepth / 36) * p.numberOfFloors * 3.6,
            unit: 'm³',
            material: 'Concrete C40/50',
            carbonPerUnit: 340,
            costPerUnit: 290
        });

        // Facade
        takeoff.push({
            category: 'ENVELOPE',
            element: 'Facade Glazing',
            description: 'Double glazed aluminium curtain wall',
            quantity: (p.buildingWidth + p.buildingDepth) * 2 * building.totalHeight * 0.6,
            unit: 'm²',
            material: 'Low-E Glazing',
            carbonPerUnit: 85,
            costPerUnit: 420
        });

        takeoff.push({
            category: 'ENVELOPE',
            element: 'Spandrel Panels',
            description: 'Insulated aluminium spandrel panels',
            quantity: (p.buildingWidth + p.buildingDepth) * 2 * building.totalHeight * 0.4,
            unit: 'm²',
            material: 'Composite Panel',
            carbonPerUnit: 65,
            costPerUnit: 310
        });

        // Internal Elements
        takeoff.push({
            category: 'INTERNAL',
            element: 'Partition Walls',
            description: '100mm plasterboard internal partitions',
            quantity: p.buildingWidth * p.buildingDepth * 0.4 * p.numberOfFloors,
            unit: 'm²',
            material: 'Plasterboard System',
            carbonPerUnit: 12,
            costPerUnit: 95
        });

        takeoff.push({
            category: 'INTERNAL',
            element: 'Floor Finishes',
            description: 'Carpet and raised access floor',
            quantity: p.buildingWidth * p.buildingDepth * p.numberOfFloors * 0.9,
            unit: 'm²',
            material: 'Composite Floor System',
            carbonPerUnit: 18,
            costPerUnit: 135
        });

        // Services
        takeoff.push({
            category: 'SERVICES',
            element: 'HVAC Systems',
            description: 'VAV air conditioning system',
            quantity: p.buildingWidth * p.buildingDepth * p.numberOfFloors,
            unit: 'm²',
            material: 'Mechanical Services',
            carbonPerUnit: 75,
            costPerUnit: 280
        });

        takeoff.push({
            category: 'SERVICES',
            element: 'Electrical Installation',
            description: 'Power, lighting and data systems',
            quantity: p.buildingWidth * p.buildingDepth * p.numberOfFloors,
            unit: 'm²',
            material: 'Electrical Services',
            carbonPerUnit: 45,
            costPerUnit: 195
        });

        takeoff.push({
            category: 'SERVICES',
            element: 'Hydraulics',
            description: 'Plumbing, drainage and fire services',
            quantity: p.buildingWidth * p.buildingDepth * p.numberOfFloors,
            unit: 'm²',
            material: 'Hydraulic Services',
            carbonPerUnit: 35,
            costPerUnit: 155
        });

        // Calculate totals
        const totalCost = takeoff.reduce((sum, item) => sum + (item.quantity * item.costPerUnit), 0);
        const totalCarbon = takeoff.reduce((sum, item) => sum + (item.quantity * item.carbonPerUnit), 0);

        return {
            projectId: building.id,
            generated: new Date().toISOString(),
            elements: takeoff,
            summary: {
                totalCost,
                totalCarbon,
                costPerSquareMetre: totalCost / (p.buildingWidth * p.buildingDepth * p.numberOfFloors),
                carbonPerSquareMetre: totalCarbon / (p.buildingWidth * p.buildingDepth * p.numberOfFloors)
            },
            categories: this.summariseByCategory(takeoff)
        };
    }

    static summariseByCategory(takeoff) {
        const categories = {};
        
        takeoff.forEach(item => {
            if (!categories[item.category]) {
                categories[item.category] = { cost: 0, carbon: 0, elements: [] };
            }
            categories[item.category].cost += item.quantity * item.costPerUnit;
            categories[item.category].carbon += item.quantity * item.carbonPerUnit;
            categories[item.category].elements.push(item.element);
        });

        return categories;
    }

    static exportToCSV(takeoff) {
        let csv = "Category,Element,Description,Quantity,Unit,Material,Unit Cost,Unit Carbon,Total Cost,Total Carbon\n";
        
        takeoff.elements.forEach(item => {
            csv += `${item.category},"${item.element}","${item.description}",${item.quantity.toFixed(2)},${item.unit},"${item.material}",${item.costPerUnit},${item.carbonPerUnit},${(item.quantity * item.costPerUnit).toFixed(0)},${(item.quantity * item.carbonPerUnit).toFixed(0)}\n`;
        });

        csv += `\n\nSummary,,,,,,,,"${takeoff.summary.totalCost.toFixed(0)}","${takeoff.summary.totalCarbon.toFixed(0)}"`;
        
        return csv;
    }

    static generateBillOfQuantities(takeoff) {
        let boq = `BILL OF QUANTITIES\n`;
        boq += `Generated: ${new Date(takeoff.generated).toLocaleString()}\n\n`;
        
        Object.entries(takeoff.categories).forEach(([category, data]) => {
            boq += `=== ${category} ===\n`;
            boq += `Total Cost: $${data.cost.toLocaleString()}\n`;
            boq += `Total Carbon: ${(data.carbon/1000).toFixed(1)} tCO2e\n\n`;
            
            takeoff.elements
                .filter(e => e.category === category)
                .forEach(item => {
                    boq += `  ${item.element}: ${item.quantity.toFixed(1)} ${item.unit} @ $${item.costPerUnit}/${item.unit} = $${(item.quantity * item.costPerUnit).toLocaleString()}\n`;
                });
            boq += `\n`;
        });

        boq += `\nTOTAL PROJECT COST: $${takeoff.summary.totalCost.toLocaleString()}\n`;
        boq += `TOTAL EMBODIED CARBON: ${(takeoff.summary.totalCarbon / 1000).toFixed(1)} tonnes CO2e\n`;
        
        return boq;
    }
}