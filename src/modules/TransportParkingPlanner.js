/**
 * TPT Building Designer
 * Transport & Parking Planner Module
 *
 * Calculates parking requirements, vehicle circulation, loading facilities
 * and site access planning according to international standards.
 */

class TransportParkingPlanner {
  constructor(buildingModel) {
    this.building = buildingModel;

    // Standard parking ratios (cars per 100m² GFA)
    this.parkingStandards = {
      NZ: { office: 1.2, retail: 3.5, residential: 0.8, hotel: 0.5 },
      AU: { office: 1.0, retail: 4.0, residential: 0.7, hotel: 0.6 },
      US: { office: 2.5, retail: 5.0, residential: 1.5, hotel: 1.2 },
      EU: { office: 0.6, retail: 2.0, residential: 0.5, hotel: 0.3 }
    };

    // Bicycle parking ratios
    this.bicycleStandards = {
      NZ: { office: 1.0, retail: 0.3, residential: 1.2, hotel: 0.2 },
      AU: { office: 0.8, retail: 0.5, residential: 1.0, hotel: 0.2 },
      US: { office: 0.2, retail: 0.1, residential: 0.3, hotel: 0.1 },
      EU: { office: 1.5, retail: 1.0, residential: 2.0, hotel: 0.5 }
    };

    this.results = {};
  }

  recalculate() {
    const region = this.building.parameters.region || 'NZ';
    const gfa = this.building.grossFloorArea;
    const storeys = this.building.parameters.storeys;

    // Calculate parking requirements
    this.results = {
      carParking: this.calculateCarParking(region, gfa),
      bicycleParking: this.calculateBicycleParking(region, gfa),
      loadingBays: this.calculateLoadingBays(gfa, storeys),
      vehicleAccess: this.calculateAccessPoints(gfa),
      circulation: this.calculateCirculationRequirements(),
      summary: {}
    };

    this.results.summary = {
      totalCarParks: this.results.carParking.totalRequired,
      totalBicycleParks: this.results.bicycleParking.totalRequired,
      loadingBays: this.results.loadingBays.required,
      siteEntries: this.results.vehicleAccess.entries,
      parkingGFA: this.results.carParking.requiredArea
    };

    return this.results;
  }

  calculateCarParking(region, gfa) {
    const standard = this.parkingStandards[region] || this.parkingStandards.NZ;
    const buildingType = 'office'; // Default for skyscraper

    const spacesRequired = Math.ceil((gfa / 100) * standard[buildingType]);
    const areaPerSpace = 25; // m² including driveways
    const requiredArea = spacesRequired * areaPerSpace;
    const levelsRequired = Math.ceil(requiredArea / (this.building.parameters.buildingWidth * this.building.parameters.buildingDepth));

    return {
      standard: standard[buildingType],
      totalRequired: spacesRequired,
      areaPerSpace: areaPerSpace,
      requiredArea: requiredArea,
      basementLevelsRequired: levelsRequired,
      disabledSpaces: Math.max(2, Math.ceil(spacesRequired * 0.02)),
      parentChildSpaces: Math.ceil(spacesRequired * 0.01)
    };
  }

  calculateBicycleParking(region, gfa) {
    const standard = this.bicycleStandards[region] || this.bicycleStandards.NZ;
    const buildingType = 'office';

    const spacesRequired = Math.ceil((gfa / 100) * standard[buildingType]);

    return {
      standard: standard[buildingType],
      totalRequired: spacesRequired,
      secureSpaces: Math.ceil(spacesRequired * 0.8),
      publicSpaces: Math.ceil(spacesRequired * 0.2),
      endOfTripFacilities: Math.ceil(spacesRequired / 30)
    };
  }

  calculateLoadingBays(gfa, storeys) {
    const baseBays = Math.ceil(gfa / 15000);
    const heightBonus = Math.floor(storeys / 30);

    return {
      required: baseBays + heightBonus,
      serviceLiftAccess: true,
      marshallingArea: (baseBays + heightBonus) * 50
    };
  }

  calculateAccessPoints(gfa) {
    return {
      entries: gfa > 50000 ? 2 : 1,
      exits: gfa > 30000 ? 3 : 2,
      serviceEntry: true,
      pedestrianEntries: Math.ceil(gfa / 20000) + 1
    };
  }

  calculateCirculationRequirements() {
    return {
      rampGradient: "1:10",
      minimumLaneWidth: 3.0,
      turningRadius: 6.0,
      maximumRampLength: 30
    };
  }

  getReport() {
    this.recalculate();

    return {
      title: 'Transport & Parking Assessment',
      results: this.results,
      standards: {
        parking: this.parkingStandards[this.building.parameters.region || 'NZ'],
        bicycle: this.bicycleStandards[this.building.parameters.region || 'NZ']
      }
    };
  }
}

export default TransportParkingPlanner;