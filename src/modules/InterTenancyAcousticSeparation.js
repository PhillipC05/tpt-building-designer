/**
 * TPT Building Designer - Inter-tenancy Acoustic Separation Calculator Module
 * Phase 14: Acoustic Performance Compliance
 * 
 * Calculates sound transmission levels between tenancies, wall/floor acoustic ratings,
 * compliance checking against building code requirements and mitigation recommendations
 */

class InterTenancyAcousticSeparation {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.standards = this.loadAcousticStandards();
    this.constructionTypes = this.loadConstructionTypes();
  }

  loadAcousticStandards() {
    return {
      NZS4121: {
        wallMinimumRw: 50,
        floorMinimumRw: 55,
        facadeMinimumRw: 45,
        corridorMinimumRw: 40
      },
      ratedConstructions: this.loadConstructionTypes()
    };
  }

  loadConstructionTypes() {
    return [
      { type: 'StudWall_100mm_SingleGib', rw: 42, mass: 45 },
      { type: 'StudWall_100mm_DoubleGib', rw: 48, mass: 65 },
      { type: 'StudWall_150mm_Insulated', rw: 52, mass: 75 },
      { type: 'ConcreteWall_150mm', rw: 58, mass: 360 },
      { type: 'ConcreteWall_200mm', rw: 62, mass: 480 },
      { type: 'ConcreteSlab_150mm', rw: 52, mass: 360 },
      { type: 'ConcreteSlab_200mm', rw: 57, mass: 480 },
      { type: 'SuspendedFloor_Concrete', rw: 55, mass: 320 },
      { type: 'RaisedAccessFloor', rw: 47, mass: 120 }
    ];
  }

  calculateWallTransmission(wallType, area) {
    const construction = this.constructionTypes.find(c => c.type === wallType);
    if (!construction) return null;

    return {
      construction: construction.type,
      rwRating: construction.rw,
      massLaw: 20 * Math.log10(construction.mass) + 20 * Math.log10(500) - 47,
      transmittedLevel: 65 - construction.rw,
      areaEffect: -10 * Math.log10(area / 10),
      overallReduction: construction.rw + (-10 * Math.log10(area / 10)),
      compliant: construction.rw >= this.standards.NZS4121.wallMinimumRw
    };
  }

  calculateFloorImpactInsulation(floorType, ceilingSystem) {
    const construction = this.constructionTypes.find(c => c.type === floorType);
    if (!construction) return null;

    const ceilingBonus = ceilingSystem === 'suspended' ? 8 : ceilingSystem === 'directFix' ? 3 : 0;

    return {
      construction: construction.type,
      rwRating: construction.rw,
      lnRating: 62 - ceilingBonus,
      ceilingSystem: ceilingSystem,
      ceilingBonus: ceilingBonus,
      overallRating: construction.rw + ceilingBonus,
      compliant: (construction.rw + ceilingBonus) >= this.standards.NZS4121.floorMinimumRw
    };
  }

  analyseTypicalFloorArrangement() {
    const floorArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    const tenanciesPerFloor = Math.floor(floorArea / 1000);
    const dividingWallLength = this.building.parameters.buildingWidth;

    return {
      tenanciesPerFloor: tenanciesPerFloor,
      dividingWallsPerFloor: tenanciesPerFloor - 1,
      averageWallArea: dividingWallLength * this.building.parameters.typicalFloorHeight,
      minimumRwRequired: this.standards.NZS4121.wallMinimumRw,
      recommendedConstruction: this.constructionTypes.filter(c => c.rw >= 50)[0].type,
      flankingRisk: this.building.parameters.typicalFloorHeight < 3.8 ? 'HIGH' : 'MEDIUM'
    };
  }

  generateAcousticReport() {
    return {
      generatedAt: new Date().toISOString(),
      standard: 'NZS 4121:2001',
      requirements: this.standards.NZS4121,
      wallAnalysis: this.calculateWallTransmission('StudWall_150mm_Insulated', 160),
      floorAnalysis: this.calculateFloorImpactInsulation('SuspendedFloor_Concrete', 'suspended'),
      floorArrangement: this.analyseTypicalFloorArrangement(),
      recommendations: this.generateRecommendations()
    };
  }

  generateRecommendations() {
    const recommendations = [];
    
    recommendations.push('✅ 150mm stud wall with R2.6 insulation and double plasterboard achieves Rw52');
    recommendations.push('✅ Suspended ceiling system provides 8dB additional impact insulation');
    recommendations.push('⚠️ High flanking transmission risk at slab edge junctions');
    recommendations.push('💡 Acoustic sealant required at all perimeter junctions');
    recommendations.push('💡 Staggered stud wall construction recommended for high noise areas');
    
    return recommendations;
  }
}

export default InterTenancyAcousticSeparation;