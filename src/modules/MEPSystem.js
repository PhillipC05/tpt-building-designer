/**
 * Mechanical Electrical Plumbing Services Design Engine
 * Full building services coordination and sizing
 */

export class MEPSystem {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.calculateServices();
    }

    calculateServices() {
        this.calculateMechanical();
        this.calculateElectrical();
        this.calculateHydraulic();
        this.calculateVerticalTransport();
        this.calculateFire();
    }

    calculateMechanical() {
        const b = this.building;
        const airChangeRate = 6;

        this.mechanical = {
            hvac: {
                totalAirFlow: (b.grossFloorArea * 3.9 * airChangeRate / 3600).toFixed(0),
                coolingLoad: b.grossFloorArea * 120,
                heatingLoad: b.grossFloorArea * 80,
                outsideAir: b.grossFloorArea * 10
            },
            chillers: {
                count: 8,
                capacity: 1200,
                totalCapacity: 9600
            },
            boilers: {
                count: 4,
                capacity: 1500,
                totalCapacity: 6000
            },
            airHandlingUnits: 48,
            ventilationRisers: 8,
            ductworkArea: b.grossFloorArea * 0.38
        };
    }

    calculateElectrical() {
        const b = this.building;

        this.electrical = {
            mainSwitchboard: {
                incomingSupply: '11kV',
                totalConnectedLoad: 12500,
                maximumDemand: 8750
            },
            transformers: {
                count: 6,
                capacity: 2000,
                totalCapacity: 12000
            },
            generators: {
                count: 2,
                capacity: 2500,
                totalCapacity: 5000
            },
            upsCapacity: 1200,
            lightingLoad: b.grossFloorArea * 12,
            powerLoad: b.grossFloorArea * 18,
            cableLength: b.grossFloorArea * 45,
            distributionBoards: 124,
            network: {
                fibreBackbone: 'OM4 100G',
                networkCabinets: Math.ceil(b.parameters.storeys / 3),
                wifiAccessPoints: Math.round(b.grossFloorArea / 80),
                cctvCameras: Math.ceil(b.parameters.storeys * 2.5),
                accessControlReaders: Math.ceil(b.parameters.storeys * 4),
                dataCablingLength: b.grossFloorArea * 25,
                security: {
                    networkZones: 5,
                    firewallSegments: 8,
                    vlanCount: Math.ceil(b.parameters.storeys / 2) + 10,
                    physicalSecurity: true,
                    encryption: 'AES-256',
                    accessPointsIsolation: true
                }
            }
        };
    }

    calculateHydraulic() {
        const b = this.building;

        this.hydraulic = {
            coldWater: {
                demandFlow: 18,
                maximumPressure: 800,
                pumpCount: 6
            },
            hotWater: {
                demandFlow: 12,
                storageVolume: 8000,
                recoveryRate: 4000
            },
            waste: {
                stackCount: 12,
                ventCount: 12,
                pumpoutCapacity: 35
            },
            fireHydrant: {
                pumpFlow: 25,
                hoseReels: 180,
                sprinklerZones: 64
            },
            leakDetection: {
                zones: Math.ceil(b.parameters.storeys / 2),
                sensorsPerFloor: Math.round(b.floorArea / 100),
                isolationValves: Math.ceil(b.parameters.storeys / 3) * 4,
                flowMeters: 24,
                floodSensors: Math.ceil(b.parameters.storeys / 5),
                autoShutoff: true
            },
            pipeLength: b.grossFloorArea * 18
        };
    }

    calculateVerticalTransport() {
        const b = this.building;

        this.lifts = {
            passenger: {
                count: 10,
                capacity: 1600,
                speed: 8,
                travel: b.totalHeight + 15
            },
            service: {
                count: 2,
                capacity: 2500,
                speed: 4
            },
            fireEvacuation: {
                count: 2,
                capacity: 2000,
                speed: 6
            },
            waitingTime: 28,
            handlingCapacity: '20% in 5 minutes'
        };

        this.escalators = {
            mainLobby: 4,
            travelSpeed: 0.5,
            width: 1000
        };
    }

    calculateFire() {
        this.fire = {
            detectionSystem: 'Addressable intelligent',
            detectorCount: 2400,
            sounderCount: 960,
            sprinklerHeadCount: 8400,
            smokeExhaustCapacity: 300,
            stairPressurisation: 6,
            fireRatedDoors: 248
        };
    }

    recalculate() {
        this.calculateServices();
    }

    getMEPReport() {
        return {
            mechanical: this.mechanical,
            electrical: this.electrical,
            hydraulic: this.hydraulic,
            lifts: this.lifts,
            escalators: this.escalators,
            fire: this.fire,
            generated: new Date()
        };
    }
}