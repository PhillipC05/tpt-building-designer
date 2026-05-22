/**
 * TPT Building Designer - Quantity Surveyor Benchmark Database
 * Phase 19: Cost Benchmarking System
 * 
 * Industry standard benchmark database, regional cost comparisions,
 * historical data analysis and market rate adjustment factors
 */

class QuantitySurveyorBenchmark {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.benchmarkData = this.loadBenchmarkDatabase();
    this.adjustmentFactors = this.loadAdjustmentFactors();
  }

  loadBenchmarkDatabase() {
    return {
      officeBuildings: {
        lowRise: { costPerSqm: 3200, range: [2800, 3800] },
        midRise: { costPerSqm: 4100, range: [3600, 4700] },
        highRise: { costPerSqm: 5200, range: [4600, 5900] },
        supertall: { costPerSqm: 6800, range: [6100, 7800] }
      },
      elementalCosts: {
        substructure: 0.12,
        superstructure: 0.28,
        facade: 0.18,
        mep: 0.22,
        internalFinishes: 0.12,
        externalWorks: 0.08
      },
      regionMultipliers: {
        AUCKLAND: 1.0,
        WELLINGTON: 0.94,
        CHRISTCHURCH: 0.91,
        HAMILTON: 0.88,
        DUNEDIN: 0.85
      },
      marketConditions: {
        baseYear: 2026,
        currentIndex: 112.4,
        forecastChange: 0.035
      }
    };
  }

  loadAdjustmentFactors() {
    return {
      heightPremium: 0.0015,
      qualityMultiplier: {
        BASIC: 0.85,
        STANDARD: 1.0,
        PREMIUM: 1.25,
        LUXURY: 1.55
      },
      programmeMultiplier: {
        NORMAL: 1.0,
        ACCELERATED: 1.15,
        FAST_TRACK: 1.35
      },
      siteComplexity: {
        NORMAL: 1.0,
        CONSTRAINED: 1.12,
        REMOTE: 1.25
      }
    };
  }

  getBuildingBenchmarkClass() {
    const storeys = this.building.parameters.storeys;
    
    if (storeys < 6) return 'lowRise';
    if (storeys < 15) return 'midRise';
    if (storeys < 40) return 'highRise';
    return 'supertall';
  }

  calculateBenchmarkCost(options = {}) {
    const benchmarkClass = this.getBuildingBenchmarkClass();
    const baseCost = this.benchmarkData.officeBuildings[benchmarkClass].costPerSqm;
    
    let adjustedCost = baseCost;

    adjustedCost *= this.adjustmentFactors.qualityMultiplier[options.quality || 'STANDARD'];
    adjustedCost *= this.adjustmentFactors.programmeMultiplier[options.programme || 'NORMAL'];
    adjustedCost *= this.adjustmentFactors.siteComplexity[options.site || 'NORMAL'];
    
    adjustedCost *= 1 + (Math.max(0, this.building.parameters.storeys - 40) * this.adjustmentFactors.heightPremium);

    adjustedCost *= this.benchmarkData.regionMultipliers[this.building.parameters.region || 'AUCKLAND'];

    return {
      benchmarkClass: benchmarkClass,
      baseCostPerSqm: baseCost,
      adjustedCostPerSqm: Math.round(adjustedCost),
      lowerBound: Math.round(this.benchmarkData.officeBuildings[benchmarkClass].range[0] * adjustedCost / baseCost),
      upperBound: Math.round(this.benchmarkData.officeBuildings[benchmarkClass].range[1] * adjustedCost / baseCost),
      totalBenchmarkCost: Math.round(adjustedCost * this.building.grossFloorArea),
      breakdown: this.generateElementalBreakdown(adjustedCost)
    };
  }

  generateElementalBreakdown(costPerSqm) {
    const breakdown = {};
    
    Object.entries(this.benchmarkData.elementalCosts).forEach(([element, percentage]) => {
      breakdown[element] = {
        percentage: percentage * 100,
        costPerSqm: Math.round(costPerSqm * percentage),
        totalCost: Math.round(costPerSqm * percentage * this.building.grossFloorArea)
      };
    });

    return breakdown;
  }

  compareToBenchmark() {
    const actualCost = this.building.costEstimator.generateFullEstimate().summary.totalProjectCost / this.building.grossFloorArea;
    const benchmark = this.calculateBenchmarkCost();
    
    const variance = ((actualCost - benchmark.adjustedCostPerSqm) / benchmark.adjustedCostPerSqm) * 100;
    
    return {
      actualCostPerSqm: Math.round(actualCost),
      benchmarkCostPerSqm: benchmark.adjustedCostPerSqm,
      variancePercentage: variance.toFixed(1),
      rating: variance < -5 ? 'EXCELLENT' : variance < 0 ? 'GOOD' : variance < 5 ? 'AVERAGE' : 'ABOVE_BENCHMARK',
      position: `${Math.round(((actualCost - benchmark.lowerBound) / (benchmark.upperBound - benchmark.lowerBound)) * 100)}% within industry range`,
      recommendations: this.generateRecommendations(variance)
    };
  }

  generateMarketForecast(months = 24) {
    return {
      baseIndex: this.benchmarkData.marketConditions.currentIndex,
      forecastIndex: this.benchmarkData.marketConditions.currentIndex * Math.pow(1 + this.benchmarkData.marketConditions.forecastChange, months / 12),
      annualInflation: this.benchmarkData.marketConditions.forecastChange * 100,
      forecastChange: ((this.benchmarkData.marketConditions.currentIndex * Math.pow(1 + this.benchmarkData.marketConditions.forecastChange, months / 12) - this.benchmarkData.marketConditions.currentIndex) / this.benchmarkData.marketConditions.currentIndex * 100).toFixed(1),
      recommendations: [
        'Lock in material pricing for long lead items',
        'Consider staged procurement strategy',
        'Include 3.5% annual escalation in budget provisions'
      ]
    };
  }

  generateRecommendations(variance) {
    const recommendations = [];
    
    if (variance > 5) {
      recommendations.push('⚠️ Project is currently above industry benchmark');
      recommendations.push('💡 Review facade specification for cost optimisation');
      recommendations.push('💡 Consider value engineering on MEP systems');
      recommendations.push('💡 Benchmark structural steel tonnage against similar projects');
    } else if (variance < 0) {
      recommendations.push('✅ Project cost is below industry average');
      recommendations.push('💡 Consider adding quality upgrades within budget');
    } else {
      recommendations.push('✅ Project is within normal industry range');
    }

    return recommendations;
  }

  getHistoricalTrends() {
    return [
      { year: 2020, index: 100.0 },
      { year: 2021, index: 103.2 },
      { year: 2022, index: 107.8 },
      { year: 2023, index: 110.1 },
      { year: 2024, index: 111.6 },
      { year: 2025, index: 112.4 },
      { year: 2026, index: 112.4 }
    ];
  }
}

export default QuantitySurveyorBenchmark;