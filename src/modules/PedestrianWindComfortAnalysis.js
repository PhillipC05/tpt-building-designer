/**
 * TPT Building Designer
 * Pedestrian Wind Comfort Analysis Module
 *
 * Predicts ground level wind speeds, comfort thresholds,
 * wind shadow analysis and mitigation recommendations.
 */

class PedestrianWindComfortAnalysis {
  constructor(buildingModel) {
    this.building = buildingModel;

    // Wind comfort thresholds (Lawson criteria)
    this.comfortThresholds = {
      UNACCEPTABLE: { speed: 10, description: 'Dangerous - standing unsafe', activities: [] },
      POOR: { speed: 7.5, description: 'Unpleasant for walking', activities: ['standing'] },
      FAIR: { speed: 5, description: 'Noticeable wind', activities: ['walking', 'short standing'] },
      GOOD: { speed: 2.5, description: 'Comfortable', activities: ['sitting', 'standing'] },
      EXCELLENT: { speed: 0, description: 'Calm conditions', activities: ['all'] }
    };

    this.results = {};
  }

  recalculate() {
    const referenceWindSpeed = this.building.parameters.windLoad * 35; // m/s @ 10m
    const buildingHeight = this.building.totalHeight;
    const buildingWidth = this.building.parameters.buildingWidth;

    const amplificationFactors = this.calculateAmplificationFactors(buildingHeight, buildingWidth);
    const windZones = this.calculateWindZones(referenceWindSpeed, buildingHeight, buildingWidth);
    const comfortClassification = this.classifyComfort(windZones);
    const shadowAnalysis = this.calculateWindShadow(buildingHeight);

    this.results = {
      referenceWindSpeed,
      amplificationFactors,
      windZones,
      comfortClassification,
      shadowAnalysis,
      summary: {}
    };

    // Generate mitigation recommendations after results object is populated
    this.results.mitigationMeasures = this.generateMitigationRecommendations();

    this.results.summary = {
      maximumGroundWindSpeed: this.results.windZones.maximumSpeed,
      averagePedestrianWindSpeed: this.results.windZones.averageSpeed,
      comfortRating: this.results.comfortClassification.overallRating,
      acceptableAreaPercentage: this.results.comfortClassification.acceptablePercentage,
      mitigationRequired: this.results.mitigationMeasures.required
    };

    return this.results;
  }

  calculateAmplificationFactors(height, _width) {
    const heightRatio = height / 100;

    return {
      corner: 1.4 + (heightRatio * 0.4),
      wake: 0.8 + (heightRatio * 0.3),
      channel: 1.2 + (heightRatio * 0.5),
      sheltered: 0.3,
      open: 1.0
    };
  }

  calculateWindZones(referenceSpeed, height, width) {
    const factors = this.calculateAmplificationFactors(height, width);
    const zones = [];

    // Corner zones (highest wind)
    zones.push({
      name: 'Building Corners',
      location: 'Within 15m of building corners',
      speed: referenceSpeed * factors.corner,
      area: 4 * 15 * 15,
      percentage: 12
    });

    // Side wake zones
    zones.push({
      name: 'Building Sides',
      location: 'Along building facades',
      speed: referenceSpeed * factors.wake,
      area: 2 * width * 25,
      percentage: 35
    });

    // Channel effect zones
    zones.push({
      name: 'Entry Plaza',
      location: 'Main entry approach',
      speed: referenceSpeed * factors.channel,
      area: 30 * 30,
      percentage: 18
    });

    // Sheltered leeside zone
    zones.push({
      name: 'Downwind Zone',
      location: 'Leeward side of building',
      speed: referenceSpeed * factors.sheltered,
      area: width * (height * 1.5),
      percentage: 25
    });

    // Open surrounding areas
    zones.push({
      name: 'Open Areas',
      location: 'Outside immediate influence',
      speed: referenceSpeed * factors.open,
      area: 2000,
      percentage: 10
    });

    const maxSpeed = Math.max(...zones.map(z => z.speed));
    const avgSpeed = zones.reduce((sum, z) => sum + (z.speed * z.percentage / 100), 0);

    return {
      zones,
      maximumSpeed: maxSpeed,
      averageSpeed: avgSpeed
    };
  }

  classifyComfort(windZones) {
    const zones = windZones.zones;
    const classification = [];
    let acceptableArea = 0;

    zones.forEach(zone => {
      let rating = 'EXCELLENT';

      if (zone.speed >= this.comfortThresholds.UNACCEPTABLE.speed) rating = 'UNACCEPTABLE';
      else if (zone.speed >= this.comfortThresholds.POOR.speed) rating = 'POOR';
      else if (zone.speed >= this.comfortThresholds.FAIR.speed) rating = 'FAIR';
      else if (zone.speed >= this.comfortThresholds.GOOD.speed) rating = 'GOOD';

      if (['GOOD', 'FAIR', 'EXCELLENT'].includes(rating)) {
        acceptableArea += zone.percentage;
      }

      classification.push({
        zone: zone.name,
        speed: zone.speed,
        rating,
        description: this.comfortThresholds[rating].description
      });
    });

    return {
      classification,
      overallRating: acceptableArea >= 80 ? 'GOOD' : acceptableArea >= 60 ? 'FAIR' : acceptableArea >= 40 ? 'POOR' : 'UNACCEPTABLE',
      acceptablePercentage: acceptableArea
    };
  }

  calculateWindShadow(height) {
    return {
      shadowLength: height * 1.2,
      shadowWidth: this.building.parameters.buildingWidth * 1.8,
      recirculationZone: height * 0.5,
      turbulenceIntensity: 0.15 + (height / 500)
    };
  }

  generateMitigationRecommendations() {
    const maxSpeed = this.results.windZones.maximumSpeed;
    const measures = [];
    let required = false;

    if (maxSpeed > 7.5) {
      required = true;
      measures.push({
        measure: 'Corner wind baffles / fins',
        priority: 'HIGH',
        effectiveness: '25-35% speed reduction',
        locations: 'Building corners at ground level'
      });
    }

    if (maxSpeed > 6) {
      required = true;
      measures.push({
        measure: 'Ground level canopy',
        priority: 'MEDIUM',
        effectiveness: '15-25% speed reduction',
        locations: 'Main entry and pedestrian access routes'
      });
    }

    if (this.results.comfortClassification.acceptablePercentage < 60) {
      required = true;
      measures.push({
        measure: 'Landscaping wind breaks',
        priority: 'MEDIUM',
        effectiveness: '20-30% speed reduction',
        locations: 'Perimeter and plaza areas'
      });
    }

    measures.push({
      measure: 'Building shape aerodynamic optimisation',
      priority: 'LOW',
      effectiveness: '10-20% overall reduction',
      locations: 'Building corners above ground level'
    });

    return {
      required,
      measures,
      estimatedEffectiveness: required ? 'Up to 40% reduction in peak wind speeds' : 'No mitigation required'
    };
  }

  getReport() {
    this.recalculate();

    return {
      title: 'Pedestrian Wind Comfort Analysis',
      referenceWindSpeed: this.results.referenceWindSpeed,
      comfortThresholds: this.comfortThresholds,
      results: this.results,
      summary: this.results.summary
    };
  }
}

export default PedestrianWindComfortAnalysis;