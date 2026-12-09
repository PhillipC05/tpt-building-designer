/**
 * TPT Building Designer - Carbon Footprint Calculator Module
 * Phase 8: Advanced Features
 * 
 * Calculates embodied carbon, operational carbon, lifecycle analysis
 * and environmental impact metrics
 */

class CarbonFootprintCalculator {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.emissionFactors = this.loadEmissionFactors();
  }

  loadEmissionFactors() {
    return {
      concrete: 0.24,
      reinforcement: 2.1,
      structuralSteel: 2.8,
      timber: 0.4,
      aluminium: 11.5,
      glass: 0.9,
      plasterboard: 0.25,
      insulation: 1.6,
      asphalt: 0.12,
      brickwork: 0.23,
      copper: 2.9,
      plastic: 3.2,
      transport: 0.18,
      craneOperation: 12.5,
      gridElectricity: 0.14,
      gasHeating: 0.21,
      diesel: 2.7
    };
  }

  calculateFullFootprint() {
    return {
      summary: this.calculateTotalEmissions(),
      embodiedCarbon: this.calculateEmbodiedCarbon(),
      constructionPhase: this.calculateConstructionEmissions(),
      operationalCarbon: this.calculateOperationalCarbon(),
      lifecycleAnalysis: this.calculateLifecycleEmissions(),
      benchmarks: this.getCarbonBenchmarks(),
      reductionOpportunities: this.identifyReductionOpportunities(),
      environmentalCertification: this.checkCertificationEligibility()
    };
  }

  calculateTotalEmissions() {
    const embodied = this.calculateEmbodiedCarbon();
    const construction = this.calculateConstructionEmissions();
    const operational = this.calculateOperationalCarbon();

    const totalEmbodied = embodied.total + construction.total;
    const total50Year = totalEmbodied + operational.total50Year;

    return {
      totalEmbodiedCarbon: Math.round(totalEmbodied),
      totalOperationalCarbon50yr: Math.round(operational.total50Year),
      totalLifecycleCarbon: Math.round(total50Year),
      carbonPerSqm: Math.round(total50Year / this.building.grossFloorArea),
      embodiedPerSqm: Math.round(totalEmbodied / this.building.grossFloorArea),
      operationalPerSqmPerYear: Math.round(operational.annualTotal / this.building.grossFloorArea)
    };
  }

  calculateEmbodiedCarbon() {
    const structuralReport = this.building.structural.getStructuralReport();
    const facadeReport = this.building.facade.getFacadeReport();
    const footprintArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    
    const materials = [
      { material: 'Concrete', quantity: structuralReport.materials.totalConcrete + (footprintArea * 2.5), factor: this.emissionFactors.concrete },
      { material: 'Reinforcement Steel', quantity: structuralReport.materials.totalReinforcement, factor: this.emissionFactors.reinforcement * 1000 },
      { material: 'Structural Steel', quantity: 0, factor: this.emissionFactors.structuralSteel * 1000 },
      { material: 'Aluminium Facade', quantity: this.building.facadeArea * 0.015, factor: this.emissionFactors.aluminium * 1000 },
      { material: 'Glass Glazing', quantity: facadeReport.quantities.glassArea * 0.006, factor: this.emissionFactors.glass * 1000 },
      { material: 'Plasterboard', quantity: this.building.grossFloorArea * 3.5, factor: this.emissionFactors.plasterboard },
      { material: 'Insulation', quantity: this.building.grossFloorArea * 0.12, factor: this.emissionFactors.insulation }
    ];

    let total = 0;
    materials.forEach(m => {
      m.emissions = m.quantity * m.factor;
      m.percentage = 0;
      total += m.emissions;
    });

    materials.forEach(m => m.percentage = Math.round((m.emissions / total) * 100));

    return { materials, total };
  }

  calculateConstructionEmissions() {
    const durationWeeks = 104;
    const structuralReport = this.building.structural.getStructuralReport();
    
    const activities = [
      { activity: 'Crane Operations', quantity: durationWeeks * 50, factor: this.emissionFactors.craneOperation },
      { activity: 'Material Transport', quantity: structuralReport.materials.totalReinforcement * 1.2, factor: this.emissionFactors.transport },
      { activity: 'Site Electricity', quantity: durationWeeks * 700, factor: this.emissionFactors.gridElectricity },
      { activity: 'Earthworks Equipment', quantity: durationWeeks * 0.5, factor: 800 },
      { activity: 'Concrete Delivery', quantity: structuralReport.materials.totalConcrete * 0.75, factor: 2.3 }
    ];

    let total = 0;
    activities.forEach(a => {
      a.emissions = a.quantity * a.factor;
      total += a.emissions;
    });

    return { activities, total };
  }

  calculateOperationalCarbon() {
    const annualElectricity = this.building.grossFloorArea * 120;
    const annualHeating = this.building.grossFloorArea * 85;
    const annualCooling = this.building.grossFloorArea * 95;
    const lifecycleYears = 50;

    return {
      annualElectricity,
      annualHeating,
      annualCooling,
      annualTotal: annualElectricity + annualHeating + annualCooling,
      total50Year: (annualElectricity + annualHeating + annualCooling) * lifecycleYears,
      electricityEmissions: annualElectricity * this.emissionFactors.gridElectricity,
      heatingEmissions: annualHeating * this.emissionFactors.gasHeating,
      coolingEmissions: annualCooling * this.emissionFactors.gridElectricity
    };
  }

  calculateLifecycleEmissions() {
    const _replacementFactors = {
      facade: 25,
      roofing: 30,
      mep: 20,
      finishes: 15
    };

    return {
      designLife: 50,
      maintenanceEmissions: this.calculateEmbodiedCarbon().total * 0.15,
      replacementEmissions: this.calculateEmbodiedCarbon().total * 0.4,
      endOfLifeEmissions: this.calculateEmbodiedCarbon().total * 0.1,
      recyclingPotential: this.calculateEmbodiedCarbon().total * 0.35
    };
  }

  getCarbonBenchmarks() {
    const currentPerSqm = this.calculateTotalEmissions().carbonPerSqm;
    
    return {
      currentProject: currentPerSqm,
      industryAverage: 1150,
      goodPractice: 850,
      bestPractice: 620,
      netZeroTarget: 350,
      rating: currentPerSqm < 620 ? 'EXCELLENT' : currentPerSqm < 850 ? 'GOOD' : currentPerSqm < 1150 ? 'AVERAGE' : 'BELOW_AVERAGE'
    };
  }

  identifyReductionOpportunities() {
    return [
      { measure: 'Low carbon concrete (30% GGBS)', reduction: 22, priority: 'HIGH', costImpact: 'LOW' },
      { measure: 'Timber floor system', reduction: 18, priority: 'HIGH', costImpact: 'NEUTRAL' },
      { measure: 'Solar PV installation', reduction: 35, priority: 'HIGH', costImpact: 'MEDIUM' },
      { measure: 'Improved facade thermal performance', reduction: 15, priority: 'MEDIUM', costImpact: 'LOW' },
      { measure: 'Green concrete for foundations', reduction: 12, priority: 'MEDIUM', costImpact: 'LOW' },
      { measure: 'Local material sourcing', reduction: 8, priority: 'LOW', costImpact: 'LOW' }
    ];
  }

  checkCertificationEligibility() {
    const score = this.calculateTotalEmissions().carbonPerSqm;
    
    return {
      'Green Star': { eligible: score < 950, rating: score < 700 ? '5 Star' : score < 850 ? '4 Star' : '3 Star' },
      'LEED': { eligible: score < 900, rating: score < 650 ? 'Platinum' : score < 800 ? 'Gold' : 'Silver' },
      'BREEAM': { eligible: score < 1000, rating: score < 600 ? 'Outstanding' : score < 750 ? 'Excellent' : 'Very Good' },
      'Living Building Challenge': { eligible: score < 400, rating: 'Petal Certification' }
    };
  }
}

export default CarbonFootprintCalculator;
