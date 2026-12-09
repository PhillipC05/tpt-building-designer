/**
 * TPT Building Designer - MEP Wiring Visualization
 * Detailed Floor MEP Wiring Visualization Module
 */

export class MEPWiringVisualization {

    static generatePowerCableRuns(plan, p, floor) {
        // Main distribution board positions
        const dbPositions = this.calculateDistributionBoardPositions(p, floor);
        
        dbPositions.forEach((db, _idx) => {
            plan.elements.push({
                type: 'DISTRIBUTION_BOARD',
                layer: 'ELECTRICAL',
                x: db.x,
                y: db.y,
                width: 1.2,
                height: 2.2,
                rating: `${Math.round(p.totalFloorLoad / p.numberOfFloors / 8)}A`,
                circuits: 36
            });

            // Run radial cables from DB
            this.generateRadialCircuits(plan, db, p);
        });
    }

    static generateDataCablingLayout(plan, p, _floor) {
        // Main comms rack positions
        plan.elements.push({
            type: 'COMMS_RACK',
            layer: 'DATA',
            x: p.buildingWidth / 2 - 5,
            y: 0,
            height: 2.0,
            uHeight: 42
        });

        // Horizontal cable runs
        const cableSpacing = 15.0;
        for (let x = -p.buildingWidth/2 + cableSpacing; x < p.buildingWidth/2; x += cableSpacing) {
            plan.elements.push({
                type: 'DATA_CABLE_TRAY',
                layer: 'DATA',
                points: [
                    { x, y: -p.buildingDepth/2 },
                    { x, y: p.buildingDepth/2 }
                ],
                width: 0.3,
                cableCount: 48
            });
        }

        // Outlet positions
        const outletSpacing = 6.0;
        for (let x = -p.buildingWidth/2 + outletSpacing; x < p.buildingWidth/2; x += outletSpacing) {
            for (let y = -p.buildingDepth/2 + outletSpacing; y < p.buildingDepth/2; y += outletSpacing) {
                plan.elements.push({
                    type: 'DATA_OUTLET',
                    layer: 'DATA',
                    x, y,
                    ports: 2
                });
            }
        }
    }

    static generateCableTrayRoutes(plan, p, _floor) {
        // Main vertical risers at core locations
        const riserPositions = [
            { x: -p.buildingWidth/2 + 4, y: -p.buildingDepth/2 + 4 },
            { x: p.buildingWidth/2 - 4, y: -p.buildingDepth/2 + 4 },
            { x: -p.buildingWidth/2 + 4, y: p.buildingDepth/2 - 4 },
            { x: p.buildingWidth/2 - 4, y: p.buildingDepth/2 - 4 }
        ];

        riserPositions.forEach(riser => {
            plan.elements.push({
                type: 'VERTICAL_RISER',
                layer: 'SERVICES',
                x: riser.x,
                y: riser.y,
                diameter: 1.5,
                floorsServed: p.numberOfFloors
            });
        });

        // Main horizontal distribution trunking
        plan.elements.push({
            type: 'MAIN_CABLE_TRAY',
            layer: 'ELECTRICAL',
            points: [
                { x: -p.buildingWidth/2 + 4, y: 0 },
                { x: p.buildingWidth/2 - 4, y: 0 }
            ],
            width: 0.6,
            depth: 0.15,
            cableCapacity: 120
        });

        // Branch cable trays
        const branchSpacing = 12.0;
        for (let y = -p.buildingDepth/2 + branchSpacing; y < p.buildingDepth/2; y += branchSpacing) {
            plan.elements.push({
                type: 'BRANCH_CABLE_TRAY',
                layer: 'ELECTRICAL',
                points: [
                    { x: 0, y },
                    { x: -p.buildingWidth/2 + 4, y },
                    { x: p.buildingWidth/2 - 4, y }
                ],
                width: 0.3
            });
        }
    }

    static calculateDistributionBoardPositions(p, _floor) {
        const positions = [];
        const dbPerFloor = Math.max(2, Math.ceil(p.buildingWidth * p.buildingDepth / 1500));
        
        for (let i = 0; i < dbPerFloor; i++) {
            positions.push({
                x: -p.buildingWidth/2 + 5 + (i * (p.buildingWidth - 10) / (dbPerFloor - 1 || 1)),
                y: -p.buildingDepth/2 + 3
            });
        }
        
        return positions;
    }

    static generateRadialCircuits(plan, db, _p) {
        // Generate outgoing circuit cables
        const circuitCount = 24;
        const spreadAngle = Math.PI;
        
        for (let i = 0; i < circuitCount; i++) {
            const angle = -spreadAngle/2 + (i * spreadAngle / circuitCount);
            const length = 8 + Math.random() * 25;
            
            plan.elements.push({
                type: 'POWER_CABLE',
                layer: 'ELECTRICAL',
                points: [
                    { x: db.x, y: db.y },
                    { x: db.x + Math.cos(angle) * length, y: db.y + Math.sin(angle) * length }
                ],
                size: '2.5mm²',
                circuit: i + 1
            });
        }
    }

    static applyToFloorPlan(plan, parameters, floorNumber) {
        this.generateCableTrayRoutes(plan, parameters, floorNumber);
        this.generatePowerCableRuns(plan, parameters, floorNumber);
        this.generateDataCablingLayout(plan, parameters, floorNumber);
        
        // Lighting circuit positions
        const lightSpacing = 5.0;
        for (let x = -parameters.buildingWidth/2 + lightSpacing; x < parameters.buildingWidth/2; x += lightSpacing) {
            for (let y = -parameters.buildingDepth/2 + lightSpacing; y < parameters.buildingDepth/2; y += lightSpacing) {
                plan.elements.push({
                    type: 'LIGHT_FITTING',
                    layer: 'ELECTRICAL',
                    x, y,
                    wattage: 36
                });
            }
        }
    }
}