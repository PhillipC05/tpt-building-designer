/**
 * TPT Building Designer - Cost Estimation Engine Module
 * Phase 8: Advanced Features
 * 
 * Provides detailed construction cost estimation with breakdowns,
 * risk analysis, market pricing and benchmarking
 */

class CostEstimationEngine {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.materialRates = this.loadMaterialPricing();
    this.labourRates = this.loadLabourRates();
    this.estimations = {};
  }

  loadMaterialPricing() {
    return {
      concrete: 320,
      reinforcement: 2850,
      structuralSteel: 4100,
      timber: 1850,
      cladding: 320,
      glazing: 480,
      facade: 850,
      drywall: 95,
      flooring: 140,
      roofing: 210,
      insulation: 75,
      plumbing: 185,
      electrical: 275,
      hvac: 320,
      fireServices: 165,
      lifts: 250000
    };
  }

  loadLabourRates() {
    return {
      general: 85,
      carpenter: 110,
      concreter: 95,
      steelFixer: 105,
      electrician: 135,
      plumber: 125,
      rigger: 115,
      craneOperator: 140,
      foreman: 160,
      projectManager: 210
    };
  }

  generateFullEstimate() {
    const summary = this.calculateTotalCost();
    
    return {
      summary,
      breakdown: {
        substructure: this.estimateSubstructure(),
        superstructure: this.estimateSuperstructure(),
        facade: this.estimateFacade(),
        fitout: this.estimateFitout(),
        services: this.estimateServices(),
        externalWorks: this.estimateExternalWorks()
      },
      preliminaries: this.calculatePreliminaries(summary.constructionCost),
      contingencies: this.calculateContingencies(summary.constructionCost),
      benchmarks: this.getCostBenchmarks(),
      riskAnalysis: this.performRiskAnalysis(),
      cashFlow: this.generateCashFlowProjection()
    };
  }

  calculateTotalCost() {
    const substructure = this.estimateSubstructure();
    const superstructure = this.estimateSuperstructure();
    const facade = this.estimateFacade();
    const fitout = this.estimateFitout();
    const services = this.estimateServices();
    const external = this.estimateExternalWorks();

    const constructionCost = substructure.total + superstructure.total + 
      facade.total + fitout.total + services.total + external.total;
    
    const preliminaries = this.calculatePreliminaries(constructionCost);
    const contingencies = this.calculateContingencies(constructionCost);
    
    const totalCost = constructionCost + preliminaries + contingencies.total;

    return {
      constructionCost,
      preliminaries,
      contingencies: contingencies.total,
      totalProjectCost: totalCost,
      costPerSqm: totalCost / this.building.grossFloorArea,
      totalFloorArea: this.building.grossFloorArea,
      unitRates: {
        structure: (superstructure.total / this.building.grossFloorArea).toFixed(2),
        facade: (facade.total / this.building.grossFloorArea).toFixed(2),
        services: (services.total / this.building.grossFloorArea).toFixed(2)
      }
    };
  }

  estimateSubstructure() {
    const items = [];
    let total = 0;
    const footprintArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    const foundationVolume = footprintArea * 2.5;

    items.push({ description: 'Foundations', quantity: foundationVolume, unit: 'm³', rate: this.materialRates.concrete * 1.5, amount: foundationVolume * this.materialRates.concrete * 1.5 });
    items.push({ description: 'Ground Slab', quantity: footprintArea, unit: 'm²', rate: 195, amount: footprintArea * 195 });
    items.push({ description: 'Basement Walls', quantity: 0, unit: 'm²', rate: 480, amount: 0 });
    
    items.forEach(item => total += item.amount);

    return { items, total };
  }

  estimateSuperstructure() {
    const items = [];
    let total = 0;
    
    // Lazy access - structural module is always attached when this method is called
    const structuralReport = this.building.structural.getStructuralReport();

    items.push({ description: 'Structural Concrete', quantity: structuralReport.materials.totalConcrete, unit: 'm³', rate: this.materialRates.concrete * 2.2, amount: structuralReport.materials.totalConcrete * this.materialRates.concrete * 2.2 });
    items.push({ description: 'Reinforcement Steel', quantity: structuralReport.materials.totalReinforcement, unit: 'tonne', rate: this.materialRates.reinforcement * 1.3, amount: structuralReport.materials.totalReinforcement * this.materialRates.reinforcement * 1.3 });
    items.push({ description: 'Floor Slabs', quantity: this.building.grossFloorArea, unit: 'm²', rate: 165, amount: this.building.grossFloorArea * 165 });
    items.push({ description: 'Stairs', quantity: 6, unit: 'flight', rate: 12500, amount: 6 * 12500 });
    
    items.forEach(item => total += item.amount);

    return { items, total };
  }

  estimateFacade() {
    const items = [];
    let total = 0;
    
    // Lazy access - facade module is always attached when this method is called
    const facadeReport = this.building.facade.getFacadeReport();

    items.push({ description: 'Curtain Wall System', quantity: this.building.facadeArea, unit: 'm²', rate: this.materialRates.facade, amount: this.building.facadeArea * this.materialRates.facade });
    items.push({ description: 'Windows & Glazing', quantity: facadeReport.quantities.glassArea, unit: 'm²', rate: this.materialRates.glazing, amount: facadeReport.quantities.glassArea * this.materialRates.glazing });
    items.push({ description: 'Cladding Panels', quantity: this.building.facadeArea * 0.3, unit: 'm²', rate: this.materialRates.cladding, amount: this.building.facadeArea * 0.3 * this.materialRates.cladding });
    
    items.forEach(item => total += item.amount);

    return { items, total };
  }

  estimateFitout() {
    const items = [];
    let total = 0;

    items.push({ description: 'Internal Partitions', quantity: this.building.grossFloorArea * 1.2, unit: 'm²', rate: this.materialRates.drywall, amount: this.building.grossFloorArea * 1.2 * this.materialRates.drywall });
    items.push({ description: 'Floor Finishes', quantity: this.building.grossFloorArea, unit: 'm²', rate: this.materialRates.flooring, amount: this.building.grossFloorArea * this.materialRates.flooring });
    items.push({ description: 'Ceilings', quantity: this.building.grossFloorArea * 0.85, unit: 'm²', rate: 85, amount: this.building.grossFloorArea * 0.85 * 85 });
    items.push({ description: 'Doors', quantity: this.building.totalDoors || 0, unit: 'each', rate: 850, amount: (this.building.totalDoors || 0) * 850 });
    
    items.forEach(item => total += item.amount);

    return { items, total };
  }

  estimateServices() {
    const items = [];
    let total = 0;

    items.push({ description: 'Electrical Installation', quantity: this.building.grossFloorArea, unit: 'm²', rate: this.materialRates.electrical, amount: this.building.grossFloorArea * this.materialRates.electrical });
    items.push({ description: 'Plumbing & Drainage', quantity: this.building.grossFloorArea, unit: 'm²', rate: this.materialRates.plumbing, amount: this.building.grossFloorArea * this.materialRates.plumbing });
    items.push({ description: 'HVAC System', quantity: this.building.grossFloorArea, unit: 'm²', rate: this.materialRates.hvac, amount: this.building.grossFloorArea * this.materialRates.hvac });
    items.push({ description: 'Fire Protection', quantity: this.building.grossFloorArea, unit: 'm²', rate: this.materialRates.fireServices, amount: this.building.grossFloorArea * this.materialRates.fireServices });
    items.push({ description: 'Vertical Transport', quantity: this.building.liftCount || 6, unit: 'lift', rate: this.materialRates.lifts, amount: (this.building.liftCount || 6) * this.materialRates.lifts });
    
    items.forEach(item => total += item.amount);

    return { items, total };
  }

  estimateExternalWorks() {
    const siteArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth * 4;
    const footprintArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    
    return {
      items: [
        { description: 'Site Works & Earthworks', amount: siteArea * 45 },
        { description: 'Paving & Hard Landscaping', amount: siteArea * 0.3 * 220 },
        { description: 'Drainage & Utilities', amount: footprintArea * 120 },
        { description: 'Landscaping', amount: siteArea * 0.4 * 85 }
      ],
      total: siteArea * 45 + siteArea * 0.3 * 220 + footprintArea * 120 + siteArea * 0.4 * 85
    };
  }

  calculatePreliminaries(constructionCost) {
    const basePrelim = 0.12;
    const durationWeeks = this.building.constructionDuration || 104;
    
    return (constructionCost * basePrelim) + (durationWeeks * 15000);
  }

  calculateContingencies(constructionCost) {
    const designContingency = 0.05;
    const constructionContingency = 0.03;
    const priceEscalation = 0.04;
    
    const baseCost = constructionCost;

    return {
      design: baseCost * designContingency,
      construction: baseCost * constructionContingency,
      escalation: baseCost * priceEscalation,
      total: baseCost * (designContingency + constructionContingency + priceEscalation)
    };
  }

  getCostBenchmarks() {
    const currentCostSqm = this.calculateTotalCost().costPerSqm;
    
    return {
      current: currentCostSqm,
      industryAverage: 4850,
      percentile25: 4200,
      percentile75: 5700,
      marketRange: { min: 3900, max: 6800 },
      comparison: currentCostSqm < 4200 ? 'BELOW_AVERAGE' : currentCostSqm < 5700 ? 'AVERAGE' : 'ABOVE_AVERAGE'
    };
  }

  performRiskAnalysis() {
    return {
      baseEstimate: this.calculateTotalCost().totalProjectCost,
      optimistic: this.calculateTotalCost().totalProjectCost * 0.92,
      pessimistic: this.calculateTotalCost().totalProjectCost * 1.18,
      confidenceLevel95: { min: this.calculateTotalCost().totalProjectCost * 0.88, max: this.calculateTotalCost().totalProjectCost * 1.25 },
      riskFactors: [
        { factor: 'Material Price Volatility', impact: 'MEDIUM', probability: 0.65 },
        { factor: 'Labour Availability', impact: 'HIGH', probability: 0.4 },
        { factor: 'Weather Delays', impact: 'MEDIUM', probability: 0.3 },
        { factor: 'Design Changes', impact: 'HIGH', probability: 0.55 }
      ]
    };
  }

  generateCashFlowProjection() {
    const totalCost = this.calculateTotalCost().totalProjectCost;
    const durationMonths = Math.round((this.building.constructionDuration || 104) / 4.33);
    const projection = [];

    const sCurveWeights = this.generateSCurveWeights(durationMonths);
    
    let cumulative = 0;
    sCurveWeights.forEach((weight, month) => {
      const amount = totalCost * weight;
      cumulative += amount;
      projection.push({
        month: month + 1,
        expenditure: Math.round(amount),
        cumulative: Math.round(cumulative),
        percentageComplete: Math.round((cumulative / totalCost) * 100)
      });
    });

    return projection;
  }

  generateSCurveWeights(months) {
    const weights = [];
    const midpoint = months / 2;
    
    for (let i = 0; i < months; i++) {
      const x = (i - midpoint) / (months / 6);
      weights.push(1 / (1 + Math.exp(-x)));
    }

    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(w => w / sum);
  }
}

export default CostEstimationEngine;
