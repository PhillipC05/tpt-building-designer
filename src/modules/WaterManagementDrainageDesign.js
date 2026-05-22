/**
 * TPT Building Designer - Water Management & Drainage Design Module
 * Phase 10: Site Engineering Features
 * 
 * Provides stormwater, drainage, rainwater harvesting and
 * water demand calculation for building developments
 */

class WaterManagementDrainageDesign {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.siteArea = this.calculateSiteArea();
    this.rainfallData = this.loadRegionalRainfallData();
    this.results = {};
  }

  loadRegionalRainfallData() {
    return {
      annualRainfall: 1200, // mm/year
      designStormIntensity: 145, // mm/hour (100 year ARI)
      stormDuration: 120, // minutes
      runoffCoefficient: {
        roof: 0.95,
        paved: 0.90,
        landscape: 0.30
      }
    };
  }

  calculateSiteArea() {
    return this.building.parameters.siteArea || (this.building.parameters.buildingWidth * this.building.parameters.buildingDepth * 3);
  }

  calculateWaterDemand() {
    const occupants = this.building.occupancy ? this.building.occupancy.totalOccupants : 1650;
    const typicalFloorArea = this.building.grossFloorArea / this.building.parameters.storeys;
    
    return {
      potableDemand: {
        domestic: occupants * 150, // L/day
        kitchen: occupants * 40,
        sanitation: occupants * 75,
        cooling: typicalFloorArea * 0.8, // L/day
        landscape: this.siteArea * 0.25 * 2,
        totalDaily: 0
      },
      nonPotableDemand: {
        toiletFlushing: occupants * 60,
        irrigation: this.siteArea * 0.3,
        cleaning: typicalFloorArea * 0.15,
        totalDaily: 0
      }
    };
  }

  calculateStormwaterRunoff() {
    const buildingFootprint = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    const hardStandArea = this.siteArea * 0.35;
    const permeableArea = this.siteArea - buildingFootprint - hardStandArea;

    const peakRunoff = (
      (buildingFootprint * this.rainfallData.runoffCoefficient.roof) +
      (hardStandArea * this.rainfallData.runoffCoefficient.paved) +
      (permeableArea * this.rainfallData.runoffCoefficient.landscape)
    ) * (this.rainfallData.designStormIntensity / 3600000); // m³/s

    return {
      catchmentAreas: {
        buildingRoof: buildingFootprint,
        pavedAreas: hardStandArea,
        permeableAreas: permeableArea,
        totalSite: this.siteArea
      },
      peakFlowRate: peakRunoff,
      totalStormVolume: peakRunoff * this.rainfallData.stormDuration * 60,
      runoffCoefficient: ((buildingFootprint * 0.95 + hardStandArea * 0.90 + permeableArea * 0.30) / this.siteArea).toFixed(2)
    };
  }

  designDrainageSystem() {
    const stormwater = this.calculateStormwaterRunoff();
    
    return {
      roofDrainage: {
        internalDrains: Math.ceil(stormwater.catchmentAreas.buildingRoof / 500),
        downpipes: Math.ceil(stormwater.catchmentAreas.buildingRoof / 800),
        pipeSize: stormwater.peakFlowRate > 0.05 ? 225 : 150,
        gutterCapacity: stormwater.catchmentAreas.buildingRoof > 1500 ? 300 : 200
      },
      siteDrainage: {
        stormwaterPits: Math.ceil(this.siteArea / 400),
        mainDrainSize: stormwater.peakFlowRate > 0.1 ? 375 : 300,
        connectionPointDiameter: 225,
        detentionTankRequired: stormwater.peakFlowRate > 0.08
      },
      detentionStorage: {
        requiredVolume: stormwater.totalStormVolume * 0.6,
        tankDimensions: this.calculateOptimalTankSize(stormwater.totalStormVolume * 0.6),
        outletRestrictorSize: 100,
        releaseRate: 0.015 // m³/s
      }
    };
  }

  calculateRainwaterHarvesting() {
    const roofArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    const annualCapture = roofArea * (this.rainfallData.annualRainfall / 1000) * 0.9;
    
    const demand = this.calculateWaterDemand();
    const nonPotableTotal = Object.values(demand.nonPotableDemand).reduce((a, b) => a + b, 0) * 365;

    return {
      collectionArea: roofArea,
      annualRainfallCapture: annualCapture,
      harvestableVolume: annualCapture * 0.85,
      tankSize: Math.min(annualCapture / 12, 50),
      replacementDemand: Math.min(annualCapture, nonPotableTotal),
      percentageReplacement: Math.min((annualCapture / nonPotableTotal) * 100, 100),
      mainsWaterSaving: annualCapture * 2.85 // $ per m³
    };
  }

  calculateOptimalTankSize(requiredVolume) {
    const height = Math.min(Math.sqrt(requiredVolume / Math.PI) * 2, 4);
    const diameter = Math.sqrt(requiredVolume / (height * Math.PI)) * 2;
    
    return {
      diameter: Math.ceil(diameter * 2) / 2,
      height: Math.ceil(height * 2) / 2,
      nominalVolume: requiredVolume.toFixed(0)
    };
  }

  generateDrainageReport() {
    const demand = this.calculateWaterDemand();
    const stormwater = this.calculateStormwaterRunoff();
    const drainage = this.designDrainageSystem();
    const harvesting = this.calculateRainwaterHarvesting();

    demand.potableDemand.totalDaily = Object.values(demand.potableDemand).reduce((a, b) => a + b, 0);
    demand.nonPotableDemand.totalDaily = Object.values(demand.nonPotableDemand).reduce((a, b) => a + b, 0);

    this.results = {
      generatedAt: new Date().toISOString(),
      waterDemand: demand,
      stormwater: stormwater,
      drainageSystem: drainage,
      rainwaterHarvesting: harvesting,
      compliance: this.checkCompliance(),
      recommendations: this.generateRecommendations()
    };

    return this.results;
  }

  checkCompliance() {
    const stormwater = this.calculateStormwaterRunoff();
    
    return {
      standard: 'AS/NZS 3500.3:2018',
      peakFlowCompliant: stormwater.peakFlowRate < 0.15,
      detentionRequired: stormwater.peakFlowRate > 0.05,
      waterEfficiencyRating: stormwater.runoffCoefficient < 0.7 ? '5 Star' : stormwater.runoffCoefficient < 0.8 ? '4 Star' : '3 Star',
      requirementsMet: stormwater.peakFlowRate < 0.12
    };
  }

  generateRecommendations() {
    const recommendations = [];
    const harvesting = this.calculateRainwaterHarvesting();
    
    if (harvesting.percentageReplacement > 50) {
      recommendations.push('✅ Rainwater harvesting system recommended for non-potable supply');
    }
    
    if (this.results.stormwater.peakFlowRate > 0.08) {
      recommendations.push('⚠️ On-site stormwater detention tank required for 100 year storm event');
    }
    
    recommendations.push('💡 Green roof implementation recommended to reduce runoff coefficient by 40%');
    recommendations.push('💡 Permeable paving recommended for car park areas');
    recommendations.push('✅ Install 150mm diameter internal roof drains at 500m² spacing');
    
    return recommendations;
  }
}

export default WaterManagementDrainageDesign;