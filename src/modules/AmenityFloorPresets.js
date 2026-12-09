/**
 * TPT Building Designer - Amenity Floor Presets
 * Specialised layout generators for non-office floor types
 */

export class AmenityFloorPresets {

    static generateRetailLayout(plan, p, _floor) {
        // Mall corridor down centre
        const mallWidth = 6.0;
        
        plan.elements.push({
            type: 'WALL',
            layer: 'MALL_CORRIDOR',
            points: [
                { x: -p.buildingWidth/2, y: -mallWidth/2 },
                { x:  p.buildingWidth/2, y: -mallWidth/2 },
                { x:  p.buildingWidth/2, y:  mallWidth/2 },
                { x: -p.buildingWidth/2, y:  mallWidth/2 },
            ],
            thickness: 0.1
        });

        // Subdivide into shop tenancies
        const shopWidth = 8.0;
        for (let x = -p.buildingWidth/2 + shopWidth/2; x < p.buildingWidth/2; x += shopWidth) {
            // Shop front partitions
            plan.elements.push({
                type: 'WALL',
                layer: 'TENANCY_PARTITION',
                points: [
                    { x, y: mallWidth/2 },
                    { x, y: p.buildingDepth/2 }
                ],
                thickness: 0.1
            });
            plan.elements.push({
                type: 'WALL',
                layer: 'TENANCY_PARTITION',
                points: [
                    { x, y: -mallWidth/2 },
                    { x, y: -p.buildingDepth/2 }
                ],
                thickness: 0.1
            });

            // Shop fronts
            plan.elements.push({
                type: 'SHOP_FRONT',
                layer: 'RETAIL',
                x,
                width: shopWidth * 0.9,
                height: 3.0
            });
        }
    }

    static generateRestaurantLayout(plan, p, _floor) {
        // Dining area 70%
        const kitchenWidth = p.buildingWidth * 0.3;

        // Commercial kitchen
        plan.elements.push({
            type: 'WALL',
            layer: 'KITCHEN',
            points: [
                { x: p.buildingWidth/2 - kitchenWidth, y: -p.buildingDepth/2 },
                { x: p.buildingWidth/2, y: -p.buildingDepth/2 },
                { x: p.buildingWidth/2, y: p.buildingDepth/2 },
                { x: p.buildingWidth/2 - kitchenWidth, y: p.buildingDepth/2 },
            ],
            thickness: 0.15
        });

        // Servery line
        plan.elements.push({
            type: 'SERVERY',
            layer: 'KITCHEN',
            points: [
                { x: p.buildingWidth/2 - kitchenWidth, y: -p.buildingDepth/2 + 2 },
                { x: p.buildingWidth/2 - kitchenWidth, y: p.buildingDepth/2 - 2 }
            ],
            width: 1.2
        });

        // Bar
        plan.elements.push({
            type: 'BAR',
            layer: 'F&B',
            x: -p.buildingWidth/2 + 5,
            y: 0,
            length: 8.0
        });

        // Table grid
        for (let x = -p.buildingWidth/2 + 3; x < p.buildingWidth/2 - kitchenWidth - 3; x += 4) {
            for (let y = -p.buildingDepth/2 + 3; y < p.buildingDepth/2 - 3; y += 4) {
                plan.elements.push({
                    type: 'DINING_TABLE',
                    x, y,
                    seats: 4
                });
            }
        }
    }

    static generateGymLayout(plan, p, _floor) {
        // Change rooms
        const changeRoomSize = 10.0;

        plan.elements.push({
            type: 'WALL',
            layer: 'CHANGE_ROOM',
            points: [
                { x: -p.buildingWidth/2, y: -p.buildingDepth/2 },
                { x: -p.buildingWidth/2 + changeRoomSize, y: -p.buildingDepth/2 },
                { x: -p.buildingWidth/2 + changeRoomSize, y: p.buildingDepth/2 },
                { x: -p.buildingWidth/2, y: p.buildingDepth/2 },
            ],
            thickness: 0.12
        });

        // Cardio zone
        for (let x = p.buildingWidth/2 - 4; x > 0; x -= 3) {
            for (let y = -p.buildingDepth/2 + 3; y < p.buildingDepth/2 - 3; y += 2.5) {
                plan.elements.push({
                    type: 'CARDIO_MACHINE',
                    x, y
                });
            }
        }

        // Free weights zone
        plan.elements.push({
            type: 'RACK',
            x: 0,
            y: 0,
            length: 6.0
        });
    }

    static generatePoolLayout(plan, p, _floor) {
        // 25m pool
        plan.elements.push({
            type: 'SWIMMING_POOL',
            x: 0,
            y: 0,
            length: 25.0,
            width: 12.5,
            depth: 1.2
        });

        // Pool deck
        plan.elements.push({
            type: 'DECK',
            layer: 'POOL',
            points: [
                { x: -15, y: -8 },
                { x: 15, y: -8 },
                { x: 15, y: 8 },
                { x: -15, y: 8 },
            ]
        });

        // Change rooms
        plan.elements.push({
            type: 'WALL',
            layer: 'CHANGE_ROOM',
            points: [
                { x: p.buildingWidth/2 - 8, y: -p.buildingDepth/2 },
                { x: p.buildingWidth/2, y: -p.buildingDepth/2 },
                { x: p.buildingWidth/2, y: p.buildingDepth/2 },
                { x: p.buildingWidth/2 - 8, y: p.buildingDepth/2 },
            ],
            thickness: 0.12
        });
    }

    static generateHelipadLayout(plan, _p, _floor) {
        // Clear all other internal elements
        plan.elements = plan.elements.filter(e => e.layer === 'EXTERIOR' || e.layer === 'STRUCTURAL');

        // Helipad landing area
        plan.elements.push({
            type: 'HELIPAD',
            x: 0,
            y: 0,
            diameter: 20.0,
            loadRating: 'TLOF 3.5t'
        });

        // Safety clear zone
        plan.elements.push({
            type: 'SAFETY_ZONE',
            x: 0,
            y: 0,
            diameter: 30.0
        });

        // Fire points
        plan.elements.push({ type: 'FIRE_POINT', x: -12, y: -12 });
        plan.elements.push({ type: 'FIRE_POINT', x:  12, y: -12 });
        plan.elements.push({ type: 'FIRE_POINT', x: -12, y:  12 });
        plan.elements.push({ type: 'FIRE_POINT', x:  12, y:  12 });
    }

    static generateHotelLayout(plan, p, _floor) {
        // Double loaded corridor
        const corridorWidth = 2.4;
        const roomDepth = 8.0;
        const roomWidth = 3.6;

        plan.elements.push({
            type: 'WALL',
            layer: 'CORRIDOR',
            points: [
                { x: -p.buildingWidth/2, y: -corridorWidth/2 },
                { x:  p.buildingWidth/2, y: -corridorWidth/2 },
                { x:  p.buildingWidth/2, y:  corridorWidth/2 },
                { x: -p.buildingWidth/2, y:  corridorWidth/2 },
            ],
            thickness: 0.1
        });

        // Guest rooms
        for (let x = -p.buildingWidth/2; x < p.buildingWidth/2; x += roomWidth) {
            // Room dividing walls
            plan.elements.push({
                type: 'WALL',
                layer: 'ROOM_PARTITION',
                points: [
                    { x, y: corridorWidth/2 },
                    { x, y: corridorWidth/2 + roomDepth }
                ],
                thickness: 0.1
            });
            plan.elements.push({
                type: 'WALL',
                layer: 'ROOM_PARTITION',
                points: [
                    { x, y: -corridorWidth/2 },
                    { x, y: -corridorWidth/2 - roomDepth }
                ],
                thickness: 0.1
            });

            // Room entry doors
            plan.elements.push({
                type: 'DOOR',
                x: x + roomWidth/2,
                y: corridorWidth/2,
                width: 0.9
            });
            plan.elements.push({
                type: 'DOOR',
                x: x + roomWidth/2,
                y: -corridorWidth/2,
                width: 0.9
            });
        }
    }

    static generateServiceLayout(plan, p, _floor) {
        // Goods lift bank
        plan.elements.push({
            type: 'GOODS_LIFT',
            x: -p.buildingWidth/2 + 5,
            y: 0,
            size: 3.0
        });

        // Loading dock
        plan.elements.push({
            type: 'LOADING_DOCK',
            x: p.buildingWidth/2 - 6,
            y: 0,
            width: 12.0,
            depth: 6.0
        });

        // Maintenance workshop
        plan.elements.push({
            type: 'WALL',
            layer: 'WORKSHOP',
            points: [
                { x: 0, y: -p.buildingDepth/2 },
                { x: 10, y: -p.buildingDepth/2 },
                { x: 10, y: p.buildingDepth/2 },
                { x: 0, y: p.buildingDepth/2 },
            ],
            thickness: 0.15
        });

        // Storage closets
        for (let y = -p.buildingDepth/2 + 3; y < p.buildingDepth/2; y += 4) {
            plan.elements.push({
                type: 'STORAGE_CLOSET',
                x: -8,
                y,
                width: 2.4,
                depth: 3.0
            });
        }
    }

    static generateStorageLayout(plan, p, _floor) {
        // Clear internal walls
        plan.elements = plan.elements.filter(e => e.layer === 'EXTERIOR' || e.layer === 'STRUCTURAL' || e.layer === 'CORE');

        // Racking grid
        const rackWidth = 2.7;
        const aisleWidth = 3.0;

        for (let x = -p.buildingWidth/2 + rackWidth/2; x < p.buildingWidth/2; x += rackWidth + aisleWidth) {
            for (let y = -p.buildingDepth/2 + 2; y < p.buildingDepth/2 - 2; y += 1.2) {
                plan.elements.push({
                    type: 'PALLET_RACK',
                    x, y,
                    length: 10.0,
                    levels: 4
                });
            }
        }
    }

    static generateVaultLayout(plan, _p, _floor) {
        // Clear all internal elements
        plan.elements = plan.elements.filter(e => e.layer === 'EXTERIOR' || e.layer === 'STRUCTURAL');

        // Secure vault
        plan.elements.push({
            type: 'WALL',
            layer: 'VAULT',
            points: [
                { x: -6, y: -6 },
                { x:  6, y: -6 },
                { x:  6, y:  6 },
                { x: -6, y:  6 },
            ],
            thickness: 0.5,
            rating: 'CLASS 5'
        });

        // Vault door
        plan.elements.push({
            type: 'VAULT_DOOR',
            x: 0,
            y: -6,
            width: 1.8,
            rating: '120MIN_FIRE'
        });

        // Man trap
        plan.elements.push({
            type: 'WALL',
            layer: 'MANTrap',
            points: [
                { x: -2, y: -9 },
                { x:  2, y: -9 },
                { x:  2, y: -6 },
                { x: -2, y: -6 },
            ],
            thickness: 0.2
        });
    }

    static generateCarParkLayout(plan, p, _floor) {
        // Clear internal walls
        plan.elements = plan.elements.filter(e => e.layer === 'EXTERIOR' || e.layer === 'STRUCTURAL');

        const parkingBayWidth = 2.5;
        const parkingBayDepth = 5.0;
        const aisleWidth = 6.0;

        // Double loaded parking bays
        for (let x = -p.buildingWidth/2 + parkingBayDepth; x < p.buildingWidth/2 - parkingBayDepth; x += parkingBayDepth + aisleWidth) {
            for (let y = -p.buildingDepth/2 + parkingBayWidth; y < p.buildingDepth/2; y += parkingBayWidth) {
                plan.elements.push({
                    type: 'PARKING_BAY',
                    x: x - parkingBayDepth/2,
                    y: y - parkingBayWidth/2,
                    width: parkingBayWidth,
                    length: parkingBayDepth,
                    accessible: false
                });
            }
        }

        // Drive aisles
        for (let x = -p.buildingWidth/2 + parkingBayDepth + aisleWidth/2; x < p.buildingWidth/2; x += parkingBayDepth + aisleWidth) {
            plan.elements.push({
                type: 'DRIVE_AISLE',
                x,
                width: aisleWidth,
                depth: p.buildingDepth
            });
        }
    }

    static generateLobbyLayout(plan, p, _floor) {
        // Main lobby clear space
        plan.elements.push({
            type: 'LOBBY',
            x: 0,
            y: -p.buildingDepth/2 + 10,
            width: 20,
            depth: 15
        });

        // Concierge desk
        plan.elements.push({
            type: 'CONCIERGE',
            x: 0,
            y: -p.buildingDepth/2 + 6
        });

        // Security turnstiles
        for (let i = -3; i <= 3; i++) {
            plan.elements.push({
                type: 'TURNSTILE',
                x: i * 2,
                y: 0
            });
        }

        // Lift lobby
        plan.elements.push({
            type: 'WALL',
            layer: 'LIFT_LOBBY',
            points: [
                { x: -8, y: 5 },
                { x:  8, y: 5 },
                { x:  8, y: 10 },
                { x: -8, y: 10 },
            ],
            thickness: 0.1
        });
    }

    static generateEndOfTripLayout(plan, p, _floor) {
        // Bike parking
        for (let x = -p.buildingWidth/2 + 2; x < 0; x += 2) {
            for (let y = -p.buildingDepth/2 + 2; y < p.buildingDepth/2; y += 1.8) {
                plan.elements.push({
                    type: 'BIKE_RACK',
                    x, y,
                    capacity: 2
                });
            }
        }

        // Showers
        for (let i = 0; i < 8; i++) {
            plan.elements.push({
                type: 'SHOWER',
                x: p.buildingWidth/2 - 3,
                y: -p.buildingDepth/2 + 3 + i * 3
            });
        }

        // Lockers
        plan.elements.push({
            type: 'LOCKER_BANK',
            x: 5,
            y: 0,
            count: 120
        });
    }

    static generateFireServicesLayout(plan, _p, _floor) {
        // Clear all other elements
        plan.elements = plan.elements.filter(e => e.layer === 'EXTERIOR' || e.layer === 'STRUCTURAL' || e.layer === 'CORE');

        // Fire tanks
        plan.elements.push({
            type: 'FIRE_TANK',
            x: -10,
            y: 0,
            volume: 45000
        });

        plan.elements.push({
            type: 'SPRINKLER_TANK',
            x: 10,
            y: 0,
            volume: 30000
        });

        // Fire pump room
        plan.elements.push({
            type: 'WALL',
            layer: 'FIRE_ROOM',
            points: [
                { x: 0, y: -6 },
                { x:  8, y: -6 },
                { x:  8, y: 6 },
                { x: 0, y: 6 },
            ],
            thickness: 0.2
        });
    }
}
