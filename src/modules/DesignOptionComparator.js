/**
 * TPT Building Designer - Design Option Comparator Module
 * Phase 9: Advanced Analysis Features
 * 
 * Provides side-by-side comparison, scoring and weighting for multiple
 * building design alternatives across all performance metrics
 */

class DesignOptionComparator {
  constructor() {
    this.options = [];
    this.criteria = this.getDefaultCriteria();
    this.weights = {};
    this.results = null;
  }

  getDefaultCriteria() {
    return [
      { id: 'capitalCost', name: 'Capital Cost', category: 'Economic', direction: 'lower', weight: 15 },
      { id: 'operatingCost', name: 'Operating Cost / yr', category: 'Economic', direction: 'lower', weight: 12 },
      { id: 'constructionTime', name: 'Construction Time', category: 'Programme', direction: 'lower', weight: 10 },
      { id: 'carbonEmbodied', name: 'Embodied Carbon', category: 'Sustainability', direction: 'lower', weight: 12 },
      { id: 'energyPerformance', name: 'Energy Rating', category: 'Sustainability', direction: 'higher', weight: 8 },
      { id: 'daylightAutonomy', name: 'Daylight Autonomy', category: 'Performance', direction: 'higher', weight: 7 },
      { id: 'acousticPerformance', name: 'Acoustic Rating', category: 'Performance', direction: 'higher', weight: 5 },
      { id: 'structuralEfficiency', name: 'Structural Efficiency', category: 'Engineering', direction: 'higher', weight: 8 },
      { id: 'codeCompliance', name: 'Code Compliance Score', category: 'Compliance', direction: 'higher', weight: 10 },
      { id: 'constructionRisk', name: 'Construction Risk', category: 'Risk', direction: 'lower', weight: 7 },
      { id: 'maintenanceCost', name: 'Maintenance Cost', category: 'Whole Life', direction: 'lower', weight: 6 },
      { id: 'flexibilityScore', name: 'Future Flexibility', category: 'Strategic', direction: 'higher', weight: 5 }
    ];
  }

  addDesignOption(optionId, name, designModel, metrics) {
    this.options.push({
      id: optionId,
      name: name,
      model: designModel,
      metrics: metrics,
      scores: {},
      totalScore: 0
    });
  }

  setCustomWeights(customWeights) {
    Object.keys(customWeights).forEach(criteriaId => {
      const criteria = this.criteria.find(c => c.id === criteriaId);
      if (criteria) {
        criteria.weight = customWeights[criteriaId];
      }
    });
    this.normaliseWeights();
  }

  normaliseWeights() {
    const totalWeight = this.criteria.reduce((sum, c) => sum + c.weight, 0);
    this.criteria.forEach(c => {
      this.weights[c.id] = c.weight / totalWeight;
    });
  }

  runComparison() {
    if (this.options.length < 2) {
      throw new Error('Minimum 2 design options required for comparison');
    }

    this.normaliseWeights();
    this.calculateNormalisedScores();
    this.calculateWeightedTotals();
    this.calculateRelativePerformance();
    this.generateRecommendation();

    return this.results;
  }

  calculateNormalisedScores() {
    this.criteria.forEach(criteria => {
      const values = this.options.map(opt => opt.metrics[criteria.id]);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const range = max - min || 1;

      this.options.forEach(option => {
        const value = option.metrics[criteria.id];
        if (criteria.direction === 'higher') {
          option.scores[criteria.id] = ((value - min) / range) * 100;
        } else {
          option.scores[criteria.id] = ((max - value) / range) * 100;
        }
      });
    });
  }

  calculateWeightedTotals() {
    this.options.forEach(option => {
      option.totalScore = this.criteria.reduce((total, criteria) => {
        return total + (option.scores[criteria.id] * this.weights[criteria.id]);
      }, 0);
    });

    this.options.sort((a, b) => b.totalScore - a.totalScore);
  }

  calculateRelativePerformance() {
    const bestScore = this.options[0].totalScore;
    this.options.forEach(option => {
      option.relativePerformance = (option.totalScore / bestScore) * 100;
      option.differenceFromBest = option.totalScore - bestScore;
    });
  }

  generateRecommendation() {
    this.results = {
      generatedAt: new Date().toISOString(),
      optionsCount: this.options.length,
      rankedOptions: this.options.map(opt => ({
        rank: this.options.indexOf(opt) + 1,
        id: opt.id,
        name: opt.name,
        totalScore: Math.round(opt.totalScore * 100) / 100,
        relativePerformance: Math.round(opt.relativePerformance * 10) / 10,
        scores: opt.scores
      })),
      criteria: this.criteria,
      sensitivityAnalysis: this.runSensitivityAnalysis(),
      strengths: this.identifyOptionStrengths(),
      weaknesses: this.identifyOptionWeaknesses(),
      recommendation: this.generateOverallRecommendation()
    };
  }

  runSensitivityAnalysis() {
    const variations = [];
    const baseScores = this.options.map(o => o.totalScore);

    this.criteria.forEach(criteria => {
      const originalWeight = criteria.weight;
      
      // Test +50% weight variation
      criteria.weight = originalWeight * 1.5;
      this.normaliseWeights();
      this.calculateWeightedTotals();
      const highVariation = this.options.map(o => o.totalScore);
      
      // Test -50% weight variation
      criteria.weight = originalWeight * 0.5;
      this.normaliseWeights();
      this.calculateWeightedTotals();
      const lowVariation = this.options.map(o => o.totalScore);

      // Reset weight
      criteria.weight = originalWeight;

      variations.push({
        criteria: criteria.id,
        stability: this.calculateRankStability(baseScores, highVariation, lowVariation)
      });
    });

    this.calculateWeightedTotals(); // Restore original ranking
    return variations;
  }

  calculateRankStability(base, high, low) {
    let changes = 0;
    for (let i = 0; i < base.length; i++) {
      if (Math.sign(base[i] - base[(i+1)%base.length]) !== Math.sign(high[i] - high[(i+1)%base.length])) changes++;
      if (Math.sign(base[i] - base[(i+1)%base.length]) !== Math.sign(low[i] - low[(i+1)%base.length])) changes++;
    }
    return 100 - (changes / (base.length * 2) * 100);
  }

  identifyOptionStrengths() {
    return this.options.map(option => {
      const topScores = Object.entries(option.scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([criteriaId]) => this.criteria.find(c => c.id === criteriaId).name);
      
      return { optionId: option.id, strengths: topScores };
    });
  }

  identifyOptionWeaknesses() {
    return this.options.map(option => {
      const lowScores = Object.entries(option.scores)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 3)
        .map(([criteriaId]) => this.criteria.find(c => c.id === criteriaId).name);
      
      return { optionId: option.id, weaknesses: lowScores };
    });
  }

  generateOverallRecommendation() {
    const bestOption = this.options[0];
    const runnerUp = this.options[1];
    const margin = bestOption.totalScore - runnerUp.totalScore;

    return {
      recommendedOption: bestOption.id,
      confidenceLevel: margin > 15 ? 'HIGH' : margin > 5 ? 'MEDIUM' : 'LOW',
      margin: Math.round(margin * 100) / 100,
      summary: `${bestOption.name} is the highest ranked option with an overall score of ${Math.round(bestOption.totalScore)}%, ${margin > 0 ? `${Math.round(margin)}% ahead of ${runnerUp.name}` : 'effectively tied with other options'}.`
    };
  }

  exportComparisonReport(format = 'json') {
    if (!this.results) {
      this.runComparison();
    }

    if (format === 'json') {
      return JSON.stringify(this.results, null, 2);
    } else if (format === 'csv') {
      return this.generateCSVReport();
    }
  }

  generateCSVReport() {
    let csv = 'Criteria,Weight,' + this.options.map(o => o.name).join(',') + '\n';
    
    this.criteria.forEach(criteria => {
      csv += `${criteria.name},${criteria.weight}%,`;
      csv += this.options.map(o => `${Math.round(o.scores[criteria.id])}%`).join(',');
      csv += '\n';
    });

    csv += '\nTotal Score,100%,' + this.options.map(o => `${Math.round(o.totalScore)}%`).join(',');
    csv += '\nRank,,,' + this.options.map((_, i) => i + 1).join(',');
    
    return csv;
  }
}

export default DesignOptionComparator;
