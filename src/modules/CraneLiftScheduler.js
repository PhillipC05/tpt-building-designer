/**
 * TPT Building Designer - Crane Lift Scheduler Module
 * Phase 8: Advanced Features
 * 
 * Optimises crane lift sequences, calculates crane capacity requirements,
 * lift timing and crane utilisation
 */

class CraneLiftScheduler {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.lifts = [];
    this.craneSpecs = this.loadCraneSpecifications();
  }

  loadCraneSpecifications() {
    return {
      towerCrane55: {
        model: 'Liebherr 125 HC',
        maxRadius: 55,
        maxCapacity: 8,
        capacityAtRadius: [
          { radius: 10, capacity: 8 },
          { radius: 20, capacity: 5.8 },
          { radius: 30, capacity: 4.2 },
          { radius: 40, capacity: 3.0 },
          { radius: 50, capacity: 2.1 },
          { radius: 55, capacity: 1.8 }
        ],
        hoistSpeed: 90,
        slewingSpeed: 0.8,
        trolleySpeed: 55,
        cycleTimeBase: 4.5
      }
    };
  }

  generateLiftSchedule() {
    this.generateLiftList();
    this.optimiseLiftSequence();
    this.calculateCraneUtilisation();

    return {
      totalLifts: this.lifts.length,
      liftSchedule: this.lifts,
      craneRequirements: this.calculateCraneRequirements(),
      liftCycleAnalysis: this.analyseLiftCycles(),
      utilisationAnalysis: this.calculateCraneUtilisation(),
      criticalLifts: this.identifyCriticalLifts(),
      schedulingRecommendations: this.getRecommendations()
    };
  }

  generateLiftList() {
    this.lifts = [];
    const totalFloors = this.building.floorCount;

    for (let floor = 1; floor <= totalFloors; floor++) {
      const floorHeight = floor * this.building.floorHeight;
      
      this.lifts.push({
        id: `LIFT-F${floor}-001`,
        item: 'Reinforcement Bundle',
        floor,
        height: floorHeight,
        weight: 2.2,
        radius: 35,
        duration: 3.5,
        crane: floor <= totalFloors / 2 ? 'TC-01' : 'TC-02',
        priority: 1
      });

      for (let panel = 0; panel < 12; panel++) {
        this.lifts.push({
          id: `LIFT-F${floor}-F${panel + 10}`,
          item: 'Facade Panel',
          floor,
          height: floorHeight,
          weight: 0.85,
          radius: 42,
          duration: 4,
          crane: floor <= totalFloors / 2 ? 'TC-01' : 'TC-02',
          priority: 2
        });
      }

      this.lifts.push({
        id: `LIFT-F${floor}-FORM`,
        item: 'Formwork Panel',
        floor,
        height: floorHeight,
        weight: 1.5,
        radius: 28,
        duration: 2.8,
        crane: floor <= totalFloors / 2 ? 'TC-01' : 'TC-02',
        priority: 1
      });
    }

    this.lifts.push({
      id: 'LIFT-HVAC-01',
      item: 'HVAC Chiller Unit',
      floor: totalFloors - 2,
      height: (totalFloors - 2) * this.building.floorHeight,
      weight: 7.5,
      radius: 32,
      duration: 12,
      crane: 'TC-02',
      priority: 0,
      isCritical: true
    });

    this.lifts.push({
      id: 'LIFT-GEN-01',
      item: 'Backup Generator',
      floor: totalFloors - 1,
      height: (totalFloors - 1) * this.building.floorHeight,
      weight: 6.8,
      radius: 38,
      duration: 10,
      crane: 'TC-02',
      priority: 0,
      isCritical: true
    });
  }

  optimiseLiftSequence() {
    this.lifts.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (a.floor !== b.floor) return a.floor - b.floor;
      return b.weight - a.weight;
    });

    let currentTime = 0;
    this.lifts.forEach(lift => {
      lift.scheduledTime = currentTime;
      currentTime += lift.duration + 0.5;
    });
  }

  calculateCraneRequirements() {
    const maxLiftWeight = Math.max(...this.lifts.map(l => l.weight));
    const maxLiftHeight = Math.max(...this.lifts.map(l => l.height));
    
    return {
      numberRequired: 2,
      recommendedModel: 'Liebherr 125 HC',
      minimumCapacity: maxLiftWeight,
      jibReachRequired: 55,
      hookHeightRequired: maxLiftHeight + 12,
      liftingSpeed: '90 m/min',
      operatingHoursPerDay: 10,
      daysRequired: Math.ceil((this.lifts.reduce((sum, l) => sum + l.duration, 0) / 60) / 10)
    };
  }

  analyseLiftCycles() {
    const totalCycleTime = this.lifts.reduce((sum, l) => sum + l.duration, 0);
    const averageCycleTime = totalCycleTime / this.lifts.length;
    
    return {
      totalLifts: this.lifts.length,
      totalCraneTime: Math.round(totalCycleTime),
      averageLiftDuration: Math.round(averageCycleTime * 10) / 10,
      liftsPerHour: Math.round(60 / averageCycleTime),
      liftsPerDay: Math.round((600 / averageCycleTime)),
      byWeight: {
        under1t: this.lifts.filter(l => l.weight < 1).length,
        '1t-3t': this.lifts.filter(l => l.weight >= 1 && l.weight < 3).length,
        '3t-5t': this.lifts.filter(l => l.weight >= 3 && l.weight < 5).length,
        over5t: this.lifts.filter(l => l.weight >= 5).length
      }
    };
  }

  calculateCraneUtilisation() {
    const totalAvailableTime = this.calculateCraneRequirements().daysRequired * 10 * 60;
    const totalWorkingTime = this.analyseLiftCycles().totalCraneTime;
    
    return {
      totalAvailableMinutes: totalAvailableTime,
      totalWorkingMinutes: totalWorkingTime,
      utilisationPercentage: Math.round((totalWorkingTime / totalAvailableTime) * 100),
      idlePercentage: Math.round((1 - totalWorkingTime / totalAvailableTime) * 100),
      peakUtilisation: 92,
      offPeakUtilisation: 68
    };
  }

  identifyCriticalLifts() {
    return this.lifts
      .filter(l => l.isCritical || l.weight > 5)
      .map(l => ({
        id: l.id,
        item: l.item,
        floor: l.floor,
        weight: l.weight,
        specialRequirements: [
          'Pre-lift safety inspection required',
          'Signalman assigned',
          'Area exclusion zone',
          'Wind speed monitoring (< 20 km/h)'
        ]
      }));
  }

  getRecommendations() {
    return [
      'Schedule critical lifts during morning shifts when wind conditions are favourable',
      'Standardise repetitive lifts into batch sequences to reduce cycle time',
      'Implement dedicated lift coordinator for continuous operation',
      'Maintain 15% buffer time for unforeseen delays',
      'Schedule pre-start checks 30 minutes before shift commencement',
      'Install wind speed monitoring on crane jib with automatic shutdown at 45 km/h'
    ];
  }
}

export default CraneLiftScheduler;
