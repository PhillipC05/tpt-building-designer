/**
 * Fire Engineering Design Module
 * Full fire safety system design and compliance calculations
 */

export class FireEngineering {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.calculateFireSystems();
    }

    calculateFireSystems() {
        this.calculateOccupancy();
        this.calculateEgress();
        this.calculateSuppression();
        this.calculateSmokeControl();
        this.calculateStructuralFireRating();
        this.calculateEmergencySystems();
    }

    calculateOccupancy() {
        const b = this.building;

        this.occupancy = {
            classification: 'Office 50m²/person',
            totalOccupants: Math.round(b.netLettableArea / 50),
            maximumFloorOccupants: Math.round(b.floorArea * (1 - b.parameters.coreRatio) / 50),
            peakPopulation: Math.round(b.netLettableArea / 40)
        };
    }

    calculateEgress() {
        const _b = this.building;

        this.egress = {
            exitStairs: 6,
            stairWidth: 1200,
            stairCapacity: 100,
            exitWidthPerPerson: 10,
            travelDistance: 30,
            refugeFloors: [15, 30, 45, 60],
            evacuationLifts: 2,
            phasedEvacuationZones: 4,
            maximumEvacuationTime: 18
        };
    }

    calculateSuppression() {
        const b = this.building;

        this.suppression = {
            sprinklerSystem: 'ESFR',
            sprinklerHeadCount: Math.round(b.grossFloorArea / 12.5),
            sprinklerZones: 64,
            fireHydrants: 122,
            hoseReels: 184,
            pumpCapacity: 25,
            tankCapacity: 120000,
            sprinklerDensity: 12.5
        };

        this.detection = {
            systemType: 'Addressable intelligent',
            smokeDetectors: 2400,
            heatDetectors: 480,
            beamDetectors: 48,
            sounders: 960,
            strobes: 480,
            voiceEvacuation: true,
            zones: 124
        };
    }

    calculateSmokeControl() {
        const _b = this.building;

        this.smokeControl = {
            stairPressurisation: 6,
            lobbyPressurisation: true,
            mechanicalSmokeExtract: true,
            extractRatePerFloor: 300,
            airChangeRate: 10,
            naturalVentilation: false,
            atriaSystems: 2,
            pressureDifferential: 50
        };
    }

    calculateStructuralFireRating() {
        const b = this.building;
        
        this.fireRating = {
            structuralElements: 120,
            coreWalls: 240,
            floorSlabs: 120,
            columns: 120,
            beams: 90,
            fireDoors: 328,
            fireStopping: 'Four hour',
            compartmentSize: 2000,
            stairs: {
                count: this.egress.exitStairs,
                fireRating: 240,
                pressurisation: true,
                lobbyRating: 120,
                fireDoorsPerStair: Math.ceil(b.parameters.storeys * 1.2)
            },
            passiveFire: {
                cavityBarriers: Math.round(b.grossFloorArea / 500),
                penetrationSeals: Math.round(b.grossFloorArea / 80),
                fireCollars: Math.ceil(b.parameters.storeys * 15),
                smokeSeals: Math.ceil(b.parameters.storeys * 8)
            }
        };
    }

    calculateEmergencySystems() {
        this.emergency = {
            emergencyLighting: 'Self contained',
            lightCount: 1240,
            exitSigns: 480,
            emergencyPowerDuration: 90,
            fireIndicatorPanel: 'Addressable network',
            firemansIntercom: 124,
            firemansOverrides: true,
            bmsIntegration: true
        };
    }

    recalculate() {
        this.calculateFireSystems();
    }

    getFireReport() {
        return {
            occupancy: this.occupancy,
            egress: this.egress,
            suppression: this.suppression,
            detection: this.detection,
            smokeControl: this.smokeControl,
            fireRating: this.fireRating,
            emergency: this.emergency,
            generated: new Date()
        };
    }
}