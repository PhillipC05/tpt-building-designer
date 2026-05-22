/**
 * TPT Building Designer - Construction Logistics Planner Module
 * Phase 8: Advanced Features
 * 
 * Optimises site layout, material deliveries, traffic flow and site utilisation
 * for construction phase planning
 */

class ConstructionLogisticsPlanner {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.siteLayout = {};
    this.deliverySchedule = [];
    this.zoneAllocation = [];
  }

  generateLogisticsPlan() {
    return {
      siteLayout: this.optimiseSiteLayout(),
      deliverySchedule: this.generateDeliverySchedule(),
      hoistAndCranePositions: this.calculateEquipmentPositions(),
      materialStorageZones: this.allocateStorageZones(),
      trafficManagement: this.planTrafficFlow(),
      siteUtilisation: this.calculateSiteUtilisation(),
      workerFacilities: this.calculateWorkerRequirements(),
      wasteManagement: this.planWasteRemoval()
    };
  }

  optimiseSiteLayout() {
    const siteArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth * 4;
    const footprintArea = this.building.parameters.buildingWidth * this.building.parameters.buildingDepth;
    const availableArea = siteArea - footprintArea;

    return {
      buildingZone: { area: footprintArea, percentage: Math.round((footprintArea / siteArea) * 100) },
      craneZone: { area: availableArea * 0.15, position: 'north-west' },
      materialStorage: { area: availableArea * 0.3 },
      laydownArea: { area: availableArea * 0.2 },
      accessRoads: { area: availableArea * 0.15 },
      siteOffices: { area: availableArea * 0.08 },
      welfareFacilities: { area: availableArea * 0.05 },
      parking: { area: availableArea * 0.07 },
      bufferZones: { area: availableArea * 0.05 }
    };
  }

  generateDeliverySchedule() {
    const schedule = [];
    const totalFloors = this.building.parameters.storeys;
    const cycleDays = 5;
    const structural = this.building.structural?.getStructuralReport?.();
    const reinforcementTonnage = structural?.materials?.totalReinforcement || 0;
    const concreteVolume = structural?.materials?.totalConcrete || 0;

    for (let floor = 0; floor < totalFloors; floor++) {
      const startDay = floor * cycleDays;

      schedule.push({ item: 'Formwork', floor: floor + 1, day: startDay, quantity: `${this.building.floorArea} m²` });
      schedule.push({ item: 'Reinforcement', floor: floor + 1, day: startDay + 1, quantity: `${(reinforcementTonnage / totalFloors).toFixed(1)} tonne` });
      schedule.push({ item: 'Concrete', floor: floor + 1, day: startDay + 2, quantity: `${(concreteVolume / totalFloors).toFixed(1)} m³` });
      schedule.push({ item: 'Facade Panels', floor: floor + 1, day: startDay + 10, quantity: `${(this.building.facadeArea / totalFloors).toFixed(1)} m²` });
      schedule.push({ item: 'MEP Materials', floor: floor + 1, day: startDay + 14, quantity: 'Full floor package' });
    }

    return schedule;
  }

  calculateEquipmentPositions() {
    const width = this.building.parameters.buildingWidth;
    const depth = this.building.parameters.buildingDepth;
    const floorCount = this.building.parameters.storeys;
    return {
      towerCranes: [
        {
          id: 'TC-01',
          position: { x: width / 4, y: depth / 2 },
          reach: 55,
          capacityAtTip: 1.8,
          serviceFloors: `1 - ${Math.ceil(floorCount / 2)}`,
          height: this.building.totalHeight * 0.6
        },
        {
          id: 'TC-02',
          position: { x: width * 0.75, y: depth / 2 },
          reach: 55,
          capacityAtTip: 1.8,
          serviceFloors: `${Math.ceil(floorCount / 2) + 1} - ${floorCount}`,
          height: this.building.totalHeight + 15
        }
      ],
      passengerHoists: [
        { id: 'HOIST-01', capacity: 18, speed: '1.6 m/s', floors: floorCount },
        { id: 'HOIST-02', capacity: 18, speed: '1.6 m/s', floors: floorCount },
        { id: 'HOIST-03', capacity: 12, speed: '1.0 m/s', floors: floorCount }
      ],
      materialHoists: [
        { id: 'MATERIAL-01', capacity: 2000, speed: '0.8 m/s' },
        { id: 'MATERIAL-02', capacity: 2000, speed: '0.8 m/s' }
      ]
    };
  }

  allocateStorageZones() {
    return [
      { zone: 'A', material: 'Structural Steel', area: 250, capacity: 50, proximityToCrane: 12 },
      { zone: 'B', material: 'Reinforcement', area: 180, capacity: 40, proximityToCrane: 8 },
      { zone: 'C', material: 'Formwork', area: 350, capacity: 80, proximityToCrane: 15 },
      { zone: 'D', material: 'Facade Panels', area: 300, capacity: 60, proximityToCrane: 20 },
      { zone: 'E', material: 'MEP Equipment', area: 200, capacity: 35, proximityToCrane: 25 },
      { zone: 'F', material: 'Drywall & Ceilings', area: 400, capacity: 100, proximityToCrane: 30 }
    ];
  }

  planTrafficFlow() {
    return {
      siteEntrances: [
        { id: 'MAIN', location: 'Western Boundary', width: 8, uses: 'Heavy vehicles, deliveries' },
        { id: 'PERSONNEL', location: 'Southern Boundary', width: 4, uses: 'Workers, visitors, light vehicles' }
      ],
      internalRoads: {
        width: 7,
        turningCircle: 18,
        oneWay: true,
        totalLength: this.building.sitePerimeter || 320
      },
      peakHourTraffic: {
        morningArrival: { vehicles: 45, time: '7:00 - 8:00 AM' },
        lunchBreak: { vehicles: 25, time: '12:00 - 1:00 PM' },
        eveningDeparture: { vehicles: 55, time: '5:00 - 6:00 PM' },
        deliveryPeak: { vehicles: 18, time: '9:00 - 11:00 AM' }
      },
      pedestrianSeparation: { provided: true, barrierType: 'Temporary Fencing', width: 2 }
    };
  }

  calculateSiteUtilisation() {
    const totalArea = this.building.floorArea * 4;
    const usedArea = Object.values(this.optimiseSiteLayout()).reduce((sum, zone) => sum + zone.area, 0);
    
    return {
      totalSiteArea: totalArea,
      utilisedArea: Math.round(usedArea),
      utilisationPercentage: Math.round((usedArea / totalArea) * 100),
      remainingArea: Math.round(totalArea - usedArea),
      remainingPercentage: Math.round(((totalArea - usedArea) / totalArea) * 100)
    };
  }

  calculateWorkerRequirements() {
    const totalFloors = this.building.parameters.storeys;
    const peakWorkers = 220 + (totalFloors * 8);
    
    return {
      peakOnSite: peakWorkers,
      averageOnSite: Math.round(peakWorkers * 0.75),
      siteOffices: { count: Math.ceil(peakWorkers / 20), area: Math.ceil(peakWorkers / 20) * 18 },
      toiletFacilities: { count: Math.ceil(peakWorkers / 15), ratio: '1 per 15 workers' },
      canteenCapacity: Math.round(peakWorkers * 0.6),
      parkingSpaces: Math.round(peakWorkers * 0.35)
    };
  }

  planWasteRemoval() {
    const totalWaste = this.building.grossFloorArea * 0.12;
    const totalFloors = this.building.parameters.storeys;

    return {
      totalConstructionWaste: Math.round(totalWaste),
      wastePerFloor: Math.round(totalWaste / totalFloors),
      skipTypes: [
        { type: 'General Waste', capacity: 9, frequency: '3 per week' },
        { type: 'Timber', capacity: 9, frequency: '2 per week' },
        { type: 'Metal', capacity: 6, frequency: '1 per week' },
        { type: 'Concrete', capacity: 12, frequency: '2 per week' }
      ],
      recyclingTarget: 0.8,
      estimatedRecyclingRate: 0.72
    };
  }
}

export default ConstructionLogisticsPlanner;
