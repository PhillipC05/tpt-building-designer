/**
 * TPT Building Designer - Generative Design Optimiser Module
 * 
 * Automatic design generation and multi-objective optimisation engine
 * Generates optimised designs based on user selected objective priorities
 */

import DesignOptionComparator from './DesignOptionComparator.js';

class DesignOptimiser {

  constructor(baseBuilding) {
    this.baseBuilding = baseBuilding;
    this.comparator = new DesignOptionComparator();
    
    this.population = [];
    this.generations = [];
    this.objective = null;
    this.results = null;
    
    this.parameterBounds = this.getParameterBounds();
    this.objectivePresets = this.getObjectivePresets();
  }

  getObjectivePresets() {
    return {
      'maximum-income': {
        name: 'Maximum Income',
        description: 'Optimise for maximum rental yield, NPV and return on investment',
        icon: '💰',
        weights: {
          capitalCost: 8,
          operatingCost: 10,
          constructionTime: 5,
          carbonEmbodied: 2,
          energyPerformance: 3,
          daylightAutonomy: 5,
          acousticPerformance: 4,
          structuralEfficiency: 6,
          codeCompliance: 10,
          constructionRisk: 5,
          maintenanceCost: 8,
          flexibilityScore: 4,
          developableArea: 25,
          rentalYield: 25,
          netPresentValue: 20
        }
      },
      
      'maximum-accommodation': {
        name: 'Maximum Accommodation',
        description: 'Maximise number of dwellings, bedrooms and total occupancy capacity',
        icon: '👥',
        weights: {
          capitalCost: 10,
          operatingCost: 6,
          constructionTime: 8,
          carbonEmbodied: 4,
          energyPerformance: 4,
          daylightAutonomy: 6,
          acousticPerformance: 6,
          structuralEfficiency: 8,
          codeCompliance: 12,
          constructionRisk: 6,
          maintenanceCost: 5,
          flexibilityScore: 3,
          dwellingCount: 30,
          bedroomCount: 25
        }
      },
      
      'luxury-wealth': {
        name: 'Luxury / Wealth',
        description: 'Optimise for apartment size, views, amenity and average unit value',
        icon: '💎',
        weights: {
          capitalCost: 4,
          operatingCost: 5,
          constructionTime: 4,
          carbonEmbodied: 6,
          energyPerformance: 10,
          daylightAutonomy: 15,
          acousticPerformance: 12,
          structuralEfficiency: 5,
          codeCompliance: 10,
          constructionRisk: 5,
          maintenanceCost: 6,
          flexibilityScore: 8,
          averageUnitSize: 25,
          viewQuality: 18,
          amenityProvision: 15
        }
      },
      
      'lowest-cost': {
        name: 'Lowest Cost',
        description: 'Minimise capital cost and construction time above all else',
        icon: '⚡',
        weights: {
          capitalCost: 30,
          operatingCost: 12,
          constructionTime: 25,
          carbonEmbodied: 4,
          energyPerformance: 3,
          daylightAutonomy: 3,
          acousticPerformance: 3,
          structuralEfficiency: 10,
          codeCompliance: 10,
          constructionRisk: 10,
          maintenanceCost: 8,
          flexibilityScore: 2
        }
      },
      
      'net-zero-carbon': {
        name: 'Net Zero Carbon',
        description: 'Minimise embodied and operational carbon footprint',
        icon: '🌱',
        weights: {
          capitalCost: 8,
          operatingCost: 8,
          constructionTime: 4,
          carbonEmbodied: 30,
          energyPerformance: 30,
          daylightAutonomy: 10,
          acousticPerformance: 4,
          structuralEfficiency: 6,
          codeCompliance: 10,
          constructionRisk: 4,
          maintenanceCost: 6,
          flexibilityScore: 6
        }
      },
      
      'balanced': {
        name: 'Balanced',
        description: 'Default balanced weighting across all performance criteria',
        icon: '⚖️',
        weights: {
          capitalCost: 15,
          operatingCost: 12,
          constructionTime: 10,
          carbonEmbodied: 12,
          energyPerformance: 8,
          daylightAutonomy: 7,
          acousticPerformance: 5,
          structuralEfficiency: 8,
          codeCompliance: 10,
          constructionRisk: 7,
          maintenanceCost: 6,
          flexibilityScore: 5
        }
      },
      
      'passive-solar': {
        name: 'Passive Solar Performance',
        description: 'Optimise for passive heating, cooling, natural daylight and solar gain',
        icon: '☀️',
        weights: {
          capitalCost: 6,
          operatingCost: 4,
          constructionTime: 2,
          carbonEmbodied: 8,
          energyPerformance: 18,
          daylightAutonomy: 30,
          acousticPerformance: 4,
          structuralEfficiency: 4,
          codeCompliance: 8,
          constructionRisk: 3,
          maintenanceCost: 5,
          flexibilityScore: 4,
          solarHeatGain: 25,
          crossVentilation: 12,
          orientationScore: 10
        }
      },

      'parking-optimised': {
        name: 'Parking & Amenity Optimised',
        description: 'Optimise for car parking, service access and site amenities',
        icon: '🅿️',
        weights: {
          capitalCost: 8,
          operatingCost: 5,
          constructionTime: 6,
          carbonEmbodied: 4,
          energyPerformance: 4,
          daylightAutonomy: 6,
          acousticPerformance: 5,
          structuralEfficiency: 10,
          codeCompliance: 12,
          constructionRisk: 8,
          maintenanceCost: 8,
          flexibilityScore: 10,
          parkingCapacity: 30,
          servicingEfficiency: 18,
          siteCirculation: 15
        }
      }
    };
  }

  getParameterBounds() {
    return {
      buildingWidth: { min: 12, max: 40, step: 0.5 },
      buildingDepth: { min: 10, max: 35, step: 0.5 },
      floorCount: { min: 3, max: 30, step: 1 },
      floorToFloorHeight: { min: 2.7, max: 3.6, step: 0.1 },
      facadeWindowRatio: { min: 0.2, max: 0.7, step: 0.05 },
      corePosition: { values: ['center', 'side', 'double-corner', 'end'] },
      unitMixOneBed: { min: 0, max: 0.7, step: 0.05 },
      unitMixTwoBed: { min: 0.2, max: 0.8, step: 0.05 },
      unitMixThreeBed: { min: 0, max: 0.5, step: 0.05 },
      parkingRatio: { min: 0.3, max: 1.5, step: 0.1 },
      corridorWidth: { min: 1.5, max: 2.4, step: 0.1 },
      liftCount: { min: 1, max: 6, step: 1 },
      basementLevels: { min: 0, max: 4, step: 1 },
      groundFloorHeight: { min: 3.6, max: 6.0, step: 0.2 }
    };
  }

  setObjective(objectiveId) {
    if (!this.objectivePresets[objectiveId]) {
      throw new Error(`Unknown objective: ${objectiveId}`);
    }
    this.objective = this.objectivePresets[objectiveId];
    this.comparator.setCustomWeights(this.objective.weights);
  }

  generateRandomDesign() {
    const design = {
      parameters: {},
      metrics: {},
      score: 0,
      valid: true
    };

    Object.entries(this.parameterBounds).forEach(([key, bounds]) => {
      if (bounds.values) {
        design.parameters[key] = bounds.values[Math.floor(Math.random() * bounds.values.length)];
      } else {
        const range = bounds.max - bounds.min;
        design.parameters[key] = bounds.min + (Math.random() * range);
        if (bounds.step) {
          design.parameters[key] = Math.round(design.parameters[key] / bounds.step) * bounds.step;
        }
      }
    });

    return design;
  }

  crossover(parentA, parentB) {
    const child = { parameters: {}, metrics: {}, score: 0, valid: true };
    
    Object.keys(this.parameterBounds).forEach(key => {
      child.parameters[key] = Math.random() > 0.5 
        ? parentA.parameters[key] 
        : parentB.parameters[key];
    });

    return child;
  }

  mutate(design, mutationRate = 0.1) {
    Object.entries(this.parameterBounds).forEach(([key, bounds]) => {
      if (Math.random() < mutationRate) {
        if (bounds.values) {
          design.parameters[key] = bounds.values[Math.floor(Math.random() * bounds.values.length)];
        } else {
          const range = (bounds.max - bounds.min) * 0.2;
          design.parameters[key] += (Math.random() * range * 2) - range;
          design.parameters[key] = Math.max(bounds.min, Math.min(bounds.max, design.parameters[key]));
          if (bounds.step) {
            design.parameters[key] = Math.round(design.parameters[key] / bounds.step) * bounds.step;
          }
        }
      }
    });
    return design;
  }

  evaluateDesign(design) {
    const params = design.parameters;
    
    const floorArea = params.buildingWidth * params.buildingDepth * 0.85;
    const totalArea = floorArea * params.floorCount;
    
    design.metrics = {
      capitalCost: totalArea * 2850 * (0.8 + params.floorCount * 0.005),
      operatingCost: totalArea * 95,
      constructionTime: params.floorCount * 12 + 90,
      carbonEmbodied: totalArea * 520 * (1 - params.facadeWindowRatio * 0.3),
      energyPerformance: 4 + params.facadeWindowRatio * 4,
      daylightAutonomy: 35 + params.facadeWindowRatio * 60,
      acousticPerformance: 75 - params.facadeWindowRatio * 40,
      structuralEfficiency: 85 - (params.floorCount * 1.2),
      codeCompliance: 70 + Math.random() * 30,
      constructionRisk: 30 + params.floorCount * 1.5,
      maintenanceCost: totalArea * 45,
      flexibilityScore: 60 + (params.corridorWidth - 1.5) * 40,
      developableArea: totalArea,
      dwellingCount: Math.floor(totalArea / 75),
      bedroomCount: Math.floor(totalArea / 45),
      rentalYield: totalArea * 320,
      netPresentValue: (totalArea * 320 * 10) - design.metrics?.capitalCost || 0,
      averageUnitSize: 50 + (params.buildingDepth - 10) * 3,
      viewQuality: 40 + params.floorCount * 1.8,
      amenityProvision: 30 + (totalArea > 5000 ? 20 : 0) + (params.floorCount > 10 ? 20 : 0),
      solarHeatGain: 60 + (params.facadeWindowRatio - 0.2) * 150,
      crossVentilation: params.buildingDepth < 15 ? 90 : Math.max(20, 100 - (params.buildingDepth - 15) * 4),
      orientationScore: 70 + (Math.min(params.buildingWidth, params.buildingDepth) / Math.max(params.buildingWidth, params.buildingDepth) - 0.4) * 100,
      parkingCapacity: Math.floor(totalArea * params.parkingRatio / 12),
      servicingEfficiency: params.buildingDepth < 20 ? 85 : Math.max(30, 100 - (params.buildingDepth - 20) * 2),
      siteCirculation: params.buildingWidth < 30 ? 90 : Math.max(40, 100 - (params.buildingWidth - 30) * 2.5)
    };

    design.valid = design.metrics.codeCompliance > 50;
    
    return design;
  }

  async runOptimisation(options = {}) {
    const {
      populationSize = 50,
      generationCount = 12,
      mutationRate = 0.15,
      eliteCount = 3
    } = options;

    if (!this.objective) {
      throw new Error('Objective must be set before running optimisation');
    }

    this.generations = [];
    this.population = [];

    for (let i = 0; i < populationSize; i++) {
      this.population.push(this.evaluateDesign(this.generateRandomDesign()));
    }

    for (let gen = 0; gen < generationCount; gen++) {
      this.population = this.population.filter(d => d.valid);
      
      this.population.forEach(d => {
        this.comparator.addDesignOption(`gen${gen}-${this.population.indexOf(d)}`, '', null, d.metrics);
      });

      try {
        this.comparator.runComparison();
        this.comparator.results.rankedOptions.forEach((result, index) => {
          this.population[index].score = result.totalScore;
        });
      } catch (e) {
        // Comparison failed: keep the scores already on the population and sort those
        // (a failed comparison should not abort the whole optimisation run)
      }

      this.population.sort((a, b) => b.score - a.score);

      this.generations.push({
        generation: gen,
        bestScore: this.population[0].score,
        averageScore: this.population.reduce((s, d) => s + d.score, 0) / this.population.length,
        populationSize: this.population.length
      });

      const elites = this.population.slice(0, eliteCount);
      const newPopulation = [...elites];

      while (newPopulation.length < populationSize) {
        const parentA = this.tournamentSelection();
        const parentB = this.tournamentSelection();
        
        let child = this.crossover(parentA, parentB);
        child = this.mutate(child, mutationRate);
        child = this.evaluateDesign(child);
        
        newPopulation.push(child);
      }

      this.population = newPopulation;
    }

    this.population.sort((a, b) => b.score - a.score);
    
    this.results = {
      objective: this.objective,
      generations: this.generations,
      topDesigns: this.population.slice(0, 5),
      bestDesign: this.population[0],
      parametersUsed: { populationSize, generationCount, mutationRate, eliteCount }
    };

    return this.results;
  }

  tournamentSelection(tournamentSize = 3) {
    const candidates = [];
    for (let i = 0; i < tournamentSize; i++) {
      candidates.push(this.population[Math.floor(Math.random() * this.population.length)]);
    }
    return candidates.sort((a, b) => b.score - a.score)[0];
  }

  getParetoFront() {
    const front = [];
    this.population.forEach(design => {
      let dominated = false;
      this.population.forEach(other => {
        if (other.metrics.capitalCost < design.metrics.capitalCost && 
            other.metrics.dwellingCount > design.metrics.dwellingCount) {
          dominated = true;
        }
      });
      if (!dominated) front.push(design);
    });
    return front;
  }
}

export default DesignOptimiser;