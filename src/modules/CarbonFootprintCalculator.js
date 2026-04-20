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
      concrete: 240,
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
      carbonPerSqm: Math.round(total50Year / this.building.totalFloorArea),
      embodiedPerSqm: Math.round(totalEmbodied / this.building.totalFloorArea),
      operationalPerSqmPerYear: Math.round(operational.annualTotal / this.building.totalFloorArea)
    };
  }

  calculateEmbodiedCarbon() {
    const materials = [
      { material: 'Concrete', quantity: this.building.structuralConcreteVolume + this.building.foundationVolume, factor: this.emissionFactors.concrete },
      { material: 'Reinforcement Steel', quantity: this.building.reinforcementTonnage, factor: this.emissionFactors.reinforcement * 1000 },
      { material: 'Structural Steel', quantity: this.building.structuralSteelTonnage || 0, factor: this.emissionFactors.structuralSteel * 1000 },
      { material: 'Aluminium Facade', quantity: this.building.facadeArea * 0.015, factor: this.emissionFactors.aluminium * 1000 },
      { material: 'Glass Glazing', quantity: this.building.glazingArea * 0.006, factor: this.emissionFactors.glass * 1000 },
      { material: 'Plasterboard', quantity: this.building.totalFloorArea * 3.5, factor: this.emissionFactors.plasterboard },
      { material: 'Insulation', quantity: this.building.totalInsulationVolume || 0, factor: this.emissionFactors.insulation }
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
    const durationWeeks = this.building.constructionDuration || 104;
    
    const activities = [
      { activity: 'Crane Operations', quantity: durationWeeks * 50, factor: this.emissionFactors.craneOperation },
      { activity: 'Material Transport', quantity: this.building.totalMaterialTonnage || 0, factor: this.emissionFactors.transport },
      { activity: 'Site Electricity', quantity: durationWeeks * 700, factor: this.emissionFactors.gridElectricity },
      { activity: 'Earthworks Equipment', quantity: durationWeeks * 0.5, factor: 800 },
      { activity: 'Concrete Delivery', quantity: this.building.structuralConcreteVolume * 0.75, factor: 2.3 }
    ];

    let total = 0;
    activities.forEach(a => {
      a.emissions = a.quantity * a.factor;
      total += a.emissions;
    });

    return { activities, total };
  }

  calculateOperationalCarbon() {
    const annualElectricity = this.building.totalFloorArea * 120;
    const annualHeating = this.building.totalFloorArea * 85;
    const annualCooling = this.building.totalFloorArea * 95;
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
    const replacementFactors = {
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
