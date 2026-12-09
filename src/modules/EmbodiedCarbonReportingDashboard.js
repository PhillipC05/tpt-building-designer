/**
 * TPT Building Designer - Embodied Carbon Reporting Dashboard
 * Carbon footprint reporting and benchmarking module
 */

export class EmbodiedCarbonReportingDashboard {

    static generateCarbonDashboard(building, takeoffData) {
        const p = building.parameters;
        const _floorArea = p.buildingWidth * p.buildingDepth * p.numberOfFloors;

        return {
            projectId: building.id,
            generated: new Date().toISOString(),
            totalEmbodiedCarbon: takeoffData.summary.totalCarbon,
            carbonPerSqm: takeoffData.summary.carbonPerSquareMetre,

            breakdownByCategory: this.breakdownByCategory(takeoffData),
            breakdownByLifecycleStage: this.breakdownByLifecycleStage(takeoffData),
            
            benchmarking: {
                projectScore: Math.round(100 - (takeoffData.summary.carbonPerSquareMetre - 400) * 0.2),
                averageOfficeBuilding: 550,
                bestPracticeTarget: 400,
                passivhausTarget: 300,
                rating: this.getCarbonRating(takeoffData.summary.carbonPerSquareMetre)
            },

            materialHotspots: this.getMaterialHotspots(takeoffData),
            reductionOpportunities: this.getReductionOpportunities(building, takeoffData),
            
            summaryMetrics: {
                totalTonnesCO2e: (takeoffData.summary.totalCarbon / 1000).toFixed(1),
                equivalentCars: Math.round(takeoffData.summary.totalCarbon / 1800),
                equivalentHomes: Math.round(takeoffData.summary.totalCarbon / 6000),
                treesRequired: Math.round(takeoffData.summary.totalCarbon / 21)
            }
        };
    }

    static breakdownByCategory(takeoffData) {
        const breakdown = [];

        Object.entries(takeoffData.categories).forEach(([category, data]) => {
            breakdown.push({
                category,
                carbon: data.carbon,
                percentage: Math.round((data.carbon / takeoffData.summary.totalCarbon) * 100),
                elements: data.elements
            });
        });

        return breakdown.sort((a, b) => b.carbon - a.carbon);
    }

    static breakdownByLifecycleStage(takeoffData) {
        // Standard EN 15804 lifecycle stages
        return [
            { stage: 'A1-A3 (Product)', carbon: takeoffData.summary.totalCarbon * 0.65, percentage: 65 },
            { stage: 'A4-A5 (Construction)', carbon: takeoffData.summary.totalCarbon * 0.15, percentage: 15 },
            { stage: 'B1-B7 (Use Phase)', carbon: takeoffData.summary.totalCarbon * 0.12, percentage: 12 },
            { stage: 'C1-C4 (End of Life)', carbon: takeoffData.summary.totalCarbon * 0.08, percentage: 8 }
        ];
    }

    static getCarbonRating(carbonPerSqm) {
        if (carbonPerSqm < 350) return { grade: 'A+', color: '#2E7D32', label: 'Exceptional' };
        if (carbonPerSqm < 450) return { grade: 'A', color: '#43A047', label: 'Excellent' };
        if (carbonPerSqm < 550) return { grade: 'B', color: '#7CB342', label: 'Good' };
        if (carbonPerSqm < 650) return { grade: 'C', color: '#C0CA33', label: 'Average' };
        if (carbonPerSqm < 750) return { grade: 'D', color: '#FDD835', label: 'Below Average' };
        if (carbonPerSqm < 900) return { grade: 'E', color: '#FB8C00', label: 'Poor' };
        return { grade: 'F', color: '#E53935', label: 'Very Poor' };
    }

    static getMaterialHotspots(takeoffData) {
        return takeoffData.elements
            .sort((a, b) => (b.quantity * b.carbonPerUnit) - (a.quantity * a.carbonPerUnit))
            .slice(0, 5)
            .map(item => ({
                element: item.element,
                description: item.description,
                carbon: item.quantity * item.carbonPerUnit,
                percentage: Math.round(((item.quantity * item.carbonPerUnit) / takeoffData.summary.totalCarbon) * 100)
            }));
    }

    static getReductionOpportunities(building, takeoffData) {
        const opportunities = [];
        const _p = building.parameters;

        // Concrete reduction
        opportunities.push({
            measure: 'Low Carbon Concrete Specification',
            description: 'Replace CEM I cement with 50% GGBS replacement',
            savingPotential: takeoffData.elements.find(e => e.element === 'Floor Slabs').carbon * 0.3,
            percentageSaving: 12,
            costImpact: 'Neutral',
            difficulty: 'Low'
        });

        // Timber structure
        opportunities.push({
            measure: 'Mass Timber Superstructure',
            description: 'Replace concrete frame with cross laminated timber',
            savingPotential: takeoffData.summary.totalCarbon * 0.35,
            percentageSaving: 35,
            costImpact: '+10%',
            difficulty: 'Medium'
        });

        // Optimised structure
        opportunities.push({
            measure: 'Structural Optimisation',
            description: 'Optimise slab thickness and column sizing',
            savingPotential: takeoffData.summary.totalCarbon * 0.12,
            percentageSaving: 12,
            costImpact: '-5%',
            difficulty: 'Medium'
        });

        // Recycled content
        opportunities.push({
            measure: 'Recycled Aluminium Content',
            description: 'Use 75% recycled aluminium for facade systems',
            savingPotential: takeoffData.elements.find(e => e.element === 'Facade Glazing').carbon * 0.4,
            percentageSaving: 8,
            costImpact: 'Neutral',
            difficulty: 'Low'
        });

        return opportunities.sort((a, b) => b.savingPotential - a.savingPotential);
    }

    static generateHTMLDashboard(dashboard) {
        const rating = dashboard.benchmarking.rating;
        
        let html = `
<!DOCTYPE html>
<html>
<head>
    <title>Embodied Carbon Dashboard</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
        .dashboard { max-width: 1200px; margin: 0 auto; }
        .card { background: white; border-radius: 8px; padding: 20px; margin: 15px 0; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #1a237e, #283593); color: white; padding: 30px; border-radius: 12px; }
        .rating-badge { display: inline-block; padding: 15px 30px; border-radius: 8px; font-size: 36px; font-weight: bold; }
        .metric-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 20px 0; }
        .metric { text-align: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px; }
        .metric-value { font-size: 28px; font-weight: bold; }
        .bar { height: 20px; background: #eee; border-radius: 10px; margin: 8px 0; overflow: hidden; }
        .bar-fill { height: 100%; border-radius: 10px; }
        .hotspot-item { padding: 12px; border-left: 4px solid #4285F4; margin: 10px 0; background: #f8f9fa; }
    </style>
</head>
<body>
<div class="dashboard">

    <div class="header">
        <h1>Embodied Carbon Dashboard</h1>
        <div style="display: flex; align-items: center; gap: 40px;">
            <div>
                <div style="font-size: 48px; font-weight: bold;">${dashboard.summaryMetrics.totalTonnesCO2e}</div>
                <div style="opacity: 0.8;">tonnes CO₂e total</div>
                <div style="font-size: 20px; margin-top: 10px;">${dashboard.carbonPerSqm.toFixed(0)} kg CO₂e / m²</div>
            </div>
            <div class="rating-badge" style="background: ${rating.color};">
                ${rating.grade}
                <div style="font-size: 14px; font-weight: normal;">${rating.label}</div>
            </div>
        </div>
    </div>

    <div class="card">
        <h2>Carbon Equivalents</h2>
        <div class="metric-grid">
            <div class="metric">
                <div class="metric-value">${dashboard.summaryMetrics.equivalentCars}</div>
                <div>Cars off the road for 1 year</div>
            </div>
            <div class="metric">
                <div class="metric-value">${dashboard.summaryMetrics.equivalentHomes}</div>
                <div>Homes annual energy use</div>
            </div>
            <div class="metric">
                <div class="metric-value">${dashboard.summaryMetrics.treesRequired}</div>
                <div>Trees required to sequester</div>
            </div>
            <div class="metric">
                <div class="metric-value">${dashboard.benchmarking.projectScore}</div>
                <div>Project Score /100</div>
            </div>
        </div>
    </div>

    <div class="card">
        <h2>Carbon Breakdown by Category</h2>
        ${dashboard.breakdownByCategory.map(cat => `
            <div>
                <div style="display: flex; justify-content: space-between;">
                    <span><strong>${cat.category}</strong></span>
                    <span>${cat.percentage}% | ${(cat.carbon / 1000).toFixed(1)} tCO2e</span>
                </div>
                <div class="bar">
                    <div class="bar-fill" style="width: ${cat.percentage}%; background: #4285F4;"></div>
                </div>
            </div>
        `).join('')}
    </div>

    <div class="card">
        <h2>Carbon Hotspots</h2>
        ${dashboard.materialHotspots.map(hs => `
            <div class="hotspot-item">
                <div style="font-weight: bold;">${hs.element} - ${hs.percentage}%</div>
                <div style="color: #666;">${hs.description}</div>
                <div>${(hs.carbon / 1000).toFixed(1)} tonnes CO₂e</div>
            </div>
        `).join('')}
    </div>

    <div class="card">
        <h2>Reduction Opportunities</h2>
        ${dashboard.reductionOpportunities.map(opp => `
            <div style="padding: 15px; border-bottom: 1px solid #eee;">
                <div style="font-weight: bold; font-size: 16px;">${opp.measure}</div>
                <div style="color: #666; margin: 5px 0;">${opp.description}</div>
                <div style="display: flex; gap: 30px; margin-top: 10px;">
                    <span>✅ Saving: <strong>${opp.percentageSaving}%</strong></span>
                    <span>💰 Cost: ${opp.costImpact}</span>
                    <span>⚙️ Difficulty: ${opp.difficulty}</span>
                </div>
            </div>
        `).join('')}
    </div>

</div>
</body>
</html>
        `;

        return html;
    }
}