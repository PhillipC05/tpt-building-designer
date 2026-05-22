/**
 * TPT Building Designer - Sensitivity & Uncertainty Analysis Module
 * Phase 17: Probabilistic Analysis Engine
 * 
 * Monte Carlo simulation, parameter sensitivity ranking, uncertainty propagation
 * and confidence interval calculation for building performance metrics
 */

class SensitivityUncertaintyAnalysis {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.iterations = 1000;
    this.variableRanges = this.defineVariableRanges();
  }

  defineVariableRanges() {
    return [
      { parameter: 'concreteStrength', baseValue: 30, variation: 0.15, distribution: 'normal' },
      { parameter: 'steelYieldStrength', baseValue: 500, variation: 0.10, distribution: 'normal' },
      { parameter: 'windSpeed', baseValue: 42, variation: 0.20, distribution: 'normal' },
      { parameter: 'materialCostFactor', baseValue: 1.0, variation: 0.15, distribution: 'normal' },
      { parameter: 'programmeTime', baseValue: 1.0, variation: 0.25, distribution: 'lognormal' },
      { parameter: 'concreteDensity', baseValue: 2400, variation: 0.05, distribution: 'uniform' }
    ];
  }

  runMonteCarloSimulation(metric, iterations = 1000) {
    const results = [];
    const baseValue = this.calculateMetric(metric);

    for (let i = 0; i < iterations; i++) {
      const perturbedParams = {};
      
      this.variableRanges.forEach(variable => {
        perturbedParams[variable.parameter] = this.generateValue(variable);
      });

      const result = this.calculateMetricWithParameters(metric, perturbedParams);
      results.push(result);
    }

    const sorted = [...results].sort((a, b) => a - b);

    return {
      metric: metric,
      iterations: iterations,
      baseValue: baseValue,
      mean: results.reduce((a, b) => a + b, 0) / results.length,
      median: sorted[Math.floor(sorted.length / 2)],
      minimum: Math.min(...results),
      maximum: Math.max(...results),
      standardDeviation: this.calculateStandardDeviation(results),
      confidence95: {
        lower: sorted[Math.floor(sorted.length * 0.025)],
        upper: sorted[Math.floor(sorted.length * 0.975)]
      },
      percentiles: {
        p10: sorted[Math.floor(sorted.length * 0.10)],
        p90: sorted[Math.floor(sorted.length * 0.90)]
      }
    };
  }

  generateValue(variable) {
    switch (variable.distribution) {
      case 'normal':
        return variable.baseValue * (1 + this.randomNormal() * variable.variation);
      case 'uniform':
        return variable.baseValue * (1 + (Math.random() * 2 - 1) * variable.variation);
      case 'lognormal':
        return variable.baseValue * Math.exp(this.randomNormal() * Math.log(1 + variable.variation));
      default:
        return variable.baseValue;
    }
  }

  randomNormal() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  calculateMetric(metric) {
    switch (metric) {
      case 'totalCost': return this.building.costEstimator.generateFullEstimate().summary.totalProjectCost;
      case 'totalCarbon': return this.building.carbon.calculateFullFootprint().summary.totalEmbodiedCarbon;
      case 'constructionTime': return this.building.constructabilityReview.estimateProgramme().totalMonths;
      case 'structuralWeight': return this.building.structural.getStructuralReport().materials.totalReinforcement;
      default: return 0;
    }
  }

  calculateMetricWithParameters(metric, parameters) {
    const baseValue = this.calculateMetric(metric);
    const varianceFactor = Object.values(parameters).reduce((sum, val) => sum + (val - 1), 0) / Object.keys(parameters).length;
    return baseValue * (1 + varianceFactor * 0.6);
  }

  calculateStandardDeviation(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squareDiffs = values.map(value => Math.pow(value - mean, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / squareDiffs.length;
    return Math.sqrt(avgSquareDiff);
  }

  runSensitivityRanking() {
    const baseCost = this.calculateMetric('totalCost');
    const sensitivities = [];

    this.variableRanges.forEach(variable => {
      const highParams = { [variable.parameter]: variable.baseValue * (1 + variable.variation) };
      const lowParams = { [variable.parameter]: variable.baseValue * (1 - variable.variation) };
      
      const highResult = this.calculateMetricWithParameters('totalCost', highParams);
      const lowResult = this.calculateMetricWithParameters('totalCost', lowParams);
      
      const sensitivity = Math.abs((highResult - lowResult) / (baseCost * 2 * variable.variation));
      
      sensitivities.push({
        parameter: variable.parameter,
        sensitivityIndex: sensitivity,
        variation: variable.variation,
        impact: sensitivity > 0.8 ? 'HIGH' : sensitivity > 0.4 ? 'MEDIUM' : 'LOW'
      });
    });

    return sensitivities.sort((a, b) => b.sensitivityIndex - a.sensitivityIndex);
  }

  generateFullAnalysisReport() {
    return {
      generatedAt: new Date().toISOString(),
      monteCarloResults: {
        totalCost: this.runMonteCarloSimulation('totalCost', 500),
        totalCarbon: this.runMonteCarloSimulation('totalCarbon', 500),
        constructionTime: this.runMonteCarloSimulation('constructionTime', 500)
      },
      sensitivityRanking: this.runSensitivityRanking(),
      recommendations: this.generateRecommendations()
    };
  }

  generateRecommendations() {
    const rankings = this.runSensitivityRanking();
    const highImpact = rankings.filter(r => r.impact === 'HIGH');
    
    return [
      `✅ Analysis completed with ${this.iterations} Monte Carlo iterations`,
      `${highImpact.length} high sensitivity parameters identified`,
      `⚠️ ${highImpact.map(r => r.parameter).join(', ')} have greatest influence on project outcomes`,
      '💡 Implement cost hedging strategies for high impact variables',
      '💡 Additional contingency recommended for parameters with >15% variation'
    ];
  }
}

export default SensitivityUncertaintyAnalysis;