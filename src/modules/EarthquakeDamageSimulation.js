/**
 * TPT Building Designer - Earthquake Damage Simulation
 * Phase 16: Seismic Performance Analysis
 * 
 * Probabilistic earthquake damage modelling, fragility curves,
 * repair cost estimation, downtime calculation and resilience assessment
 */

class EarthquakeDamageSimulation {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.fragilityCurves = this.loadFragilityDatabase();
    this.repairCostFactors = this.loadRepairCostData();
  }

  loadFragilityDatabase() {
    return {
      structuralSystems: {
        STEEL_MOMENT_FRAME: {
          slight: { median: 0.12, beta: 0.45 },
          moderate: { median: 0.25, beta: 0.42 },
          extensive: { median: 0.40, beta: 0.40 },
          complete: { median: 0.65, beta: 0.38 }
        },
        CONCRETE_FRAME: {
          slight: { median: 0.10, beta: 0.48 },
          moderate: { median: 0.22, beta: 0.45 },
          extensive: { median: 0.37, beta: 0.42 },
          complete: { median: 0.60, beta: 0.40 }
        },
        TIMBER: {
          slight: { median: 0.08, beta: 0.52 },
          moderate: { median: 0.18, beta: 0.48 },
          extensive: { median: 0.32, beta: 0.45 },
          complete: { median: 0.55, beta: 0.42 }
        },
        MASONRY: {
          slight: { median: 0.07, beta: 0.55 },
          moderate: { median: 0.15, beta: 0.50 },
          extensive: { median: 0.28, beta: 0.48 },
          complete: { median: 0.45, beta: 0.45 }
        }
      },
      damageStateThresholds: [0, 0.07, 0.20, 0.40, 1.0]
    };
  }

  loadRepairCostData() {
    return {
      replacementCostPerSqm: 4500,
      damageCostRatios: {
        none: 0,
        slight: 0.03,
        moderate: 0.15,
        extensive: 0.50,
        complete: 1.0
      },
      downtimeDays: {
        none: 0,
        slight: 7,
        moderate: 60,
        extensive: 180,
        complete: 365
      },
      reoccupancyThreshold: 0.12
    };
  }

  getStructuralSystem() {
    return this.building.parameters.structuralSystem || 'CONCRETE_FRAME';
  }

  calculateLogNormalCDF(x, median, beta) {
    if (x <= 0) return 0;
    const z = (Math.log(x / median)) / beta;
    return 0.5 * (1 + this.erf(z / Math.sqrt(2)));
  }

  erf(x) {
    const a1 =  0.254829592;
    const a2 = -0.284496736;
    const a3 =  1.421413741;
    const a4 = -1.453152027;
    const a5 =  1.061405429;
    const p  =  0.3275911;

    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);

    const t = 1 / (1 + p * x);
    const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  calculateDamageProbabilities(pga) {
    const system = this.getStructuralSystem();
    const curves = this.fragilityCurves.structuralSystems[system];

    const probabilities = {
      slight: this.calculateLogNormalCDF(pga, curves.slight.median, curves.slight.beta),
      moderate: this.calculateLogNormalCDF(pga, curves.moderate.median, curves.moderate.beta),
      extensive: this.calculateLogNormalCDF(pga, curves.extensive.median, curves.extensive.beta),
      complete: this.calculateLogNormalCDF(pga, curves.complete.median, curves.complete.beta)
    };

    return {
      none: 1 - probabilities.slight,
      slight: probabilities.slight - probabilities.moderate,
      moderate: probabilities.moderate - probabilities.extensive,
      extensive: probabilities.extensive - probabilities.complete,
      complete: probabilities.complete
    };
  }

  simulateEarthquake(pga = 0.25) {
    const damageProbs = this.calculateDamageProbabilities(pga);
    const expectedDamage = this.calculateExpectedDamageState(damageProbs);
    const repairCost = this.calculateRepairCost(expectedDamage);
    const downtime = this.calculateDowntime(expectedDamage);

    return {
      inputPGA: pga,
      structuralSystem: this.getStructuralSystem(),
      damageProbabilities: {
        none: (damageProbs.none * 100).toFixed(1) + '%',
        slight: (damageProbs.slight * 100).toFixed(1) + '%',
        moderate: (damageProbs.moderate * 100).toFixed(1) + '%',
        extensive: (damageProbs.extensive * 100).toFixed(1) + '%',
        complete: (damageProbs.complete * 100).toFixed(1) + '%'
      },
      expectedDamageState: expectedDamage,
      repairCostEstimate: repairCost,
      estimatedDowntime: downtime,
      resilienceScore: this.calculateResilienceScore(expectedDamage),
      recommendations: this.generateRecommendations(expectedDamage)
    };
  }

  calculateExpectedDamageState(probabilities) {
    const weights = { none: 0, slight: 1, moderate: 2, extensive: 3, complete: 4 };
    let score = 0;
    
    Object.entries(probabilities).forEach(([state, prob]) => {
      score += weights[state] * prob;
    });

    if (score < 0.5) return 'NONE';
    if (score < 1.5) return 'SLIGHT';
    if (score < 2.5) return 'MODERATE';
    if (score < 3.5) return 'EXTENSIVE';
    return 'COMPLETE';
  }

  calculateRepairCost(damageState) {
    const ratio = this.repairCostFactors.damageCostRatios[damageState.toLowerCase()];
    const totalRepCost = this.repairCostFactors.replacementCostPerSqm * this.building.grossFloorArea * ratio;
    
    return {
      damageRatio: ratio * 100 + '%',
      totalCost: Math.round(totalRepCost),
      perSqm: Math.round(totalRepCost / this.building.grossFloorArea)
    };
  }

  calculateDowntime(damageState) {
    return this.repairCostFactors.downtimeDays[damageState.toLowerCase()];
  }

  calculateResilienceScore(damageState) {
    const scores = { none: 100, slight: 85, moderate: 60, extensive: 25, complete: 0 };
    return scores[damageState.toLowerCase()];
  }

  generateRecommendations(damageState) {
    const recommendations = [];

    switch(damageState) {
      case 'NONE':
        recommendations.push('✅ Building expected to remain fully functional');
        recommendations.push('✅ No significant structural damage anticipated');
        break;
      case 'SLIGHT':
        recommendations.push('⚠️ Minor cosmetic damage expected');
        recommendations.push('💡 No structural repairs required');
        break;
      case 'MODERATE':
        recommendations.push('⚠️ Significant structural damage possible');
        recommendations.push('💡 Professional engineering inspection required');
        recommendations.push('💡 Consider seismic strengthening upgrade');
        break;
      case 'EXTENSIVE':
        recommendations.push('🔴 Major structural damage likely');
        recommendations.push('💡 Building may require partial demolition');
        recommendations.push('💡 Immediate upgrade strongly recommended');
        break;
      case 'COMPLETE':
        recommendations.push('🔴 Building likely to be beyond economic repair');
        recommendations.push('💡 Complete replacement or major reconstruction required');
        break;
    }

    return recommendations;
  }

  generatePerformanceCurve() {
    const points = [];
    for (let pga = 0; pga <= 0.8; pga += 0.05) {
      points.push({
        pga: pga,
        damage: this.calculateDamageProbabilities(pga)
      });
    }
    return points;
  }
}

export default EarthquakeDamageSimulation;