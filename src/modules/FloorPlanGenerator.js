/**
 * TPT Building Designer - Floor Plan Generator
 * Automatic architectural floor plan, section and elevation generation
 */

import { AmenityFloorPresets } from './AmenityFloorPresets.js';

export class FloorPlanGenerator {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.scale = 100; // 1:100 default scale
    }

    generateFloorPlan(level, options = {}) {
        const floor = this.building.getFloor(level);
        const p = this.building.parameters;
        const coreSize = Math.sqrt(this.building.floorArea * p.coreRatio);
        
        const plan = {
            level,
            elevation: floor.elevation,
            height: floor.height,
            type: floor.type,
            dimensions: {
                width: p.buildingWidth,
                depth: p.buildingDepth
            },
            scale: options.scale || this.scale,
            elements: []
        };
        
        // Outer walls
        plan.elements.push({
            type: 'WALL',
            layer: 'EXTERIOR',
            points: [
                { x: -p.buildingWidth/2, y: -p.buildingDepth/2 },
                { x:  p.buildingWidth/2, y: -p.buildingDepth/2 },
                { x:  p.buildingWidth/2, y:  p.buildingDepth/2 },
                { x: -p.buildingWidth/2, y:  p.buildingDepth/2 },
                { x: -p.buildingWidth/2, y: -p.buildingDepth/2 }
            ],
            thickness: 0.2
        });
        
        // Proper core layout
        const corridorWidth = 1.8;
        
        // Service core walls
        plan.elements.push({
            type: 'WALL',
            layer: 'CORE',
            points: [
                { x: -coreSize/2, y: -coreSize/2 },
                { x:  coreSize/2, y: -coreSize/2 },
                { x:  coreSize/2, y:  coreSize/2 },
                { x: -coreSize/2, y:  coreSize/2 },
                { x: -coreSize/2, y: -coreSize/2 }
            ],
            thickness: 0.2
        });

        // Internal core partitions
        const liftWidth = 2.4;
        const stairWidth = 3.0;
        
        // Lift bank (4 lifts)
        for (let i = 0; i < 4; i++) {
            plan.elements.push({
                type: 'WALL',
                layer: 'CORE_INTERNAL',
                points: [
                    { x: -coreSize/2 + 0.5 + i * liftWidth, y: -coreSize/2 + 0.5 },
                    { x: -coreSize/2 + 0.5 + i * liftWidth, y: -coreSize/2 + 3.0 }
                ],
                thickness: 0.15
            });
        }

        // Fire stairs
        plan.elements.push({
            type: 'WALL',
            layer: 'CORE_INTERNAL',
            points: [
                { x: coreSize/2 - stairWidth - 0.5, y: -coreSize/2 + 0.5 },
                { x: coreSize/2 - stairWidth - 0.5, y: coreSize/2 - 0.5 }
            ],
            thickness: 0.15
        });

        // Service shafts
        const shaftSize = 1.2;
        for (let i = 0; i < 3; i++) {
            plan.elements.push({
                type: 'SHAFT',
                layer: 'CORE_INTERNAL',
                x: coreSize/2 - 0.5 - i*shaftSize*1.5,
                y: coreSize/2 - 0.5 - shaftSize/2,
                size: shaftSize,
                purpose: ['MECHANICAL', 'ELECTRICAL', 'PLUMBING'][i]
            });
        }

        // Apply floor type specific layout. Amenity floors have type 'AMENITY' and keep
        // the actual kind in amenityType, so switch on that (null/custom falls back to office).
        switch(floor.amenityType || 'office') {
            case 'retail':
                AmenityFloorPresets.generateRetailLayout(plan, p, floor);
                break;
            case 'restaurant':
                AmenityFloorPresets.generateRestaurantLayout(plan, p, floor);
                break;
            case 'gym':
                AmenityFloorPresets.generateGymLayout(plan, p, floor);
                break;
            case 'pool':
                AmenityFloorPresets.generatePoolLayout(plan, p, floor);
                break;
            case 'helipad':
                AmenityFloorPresets.generateHelipadLayout(plan, p, floor);
                break;
            case 'hotel':
                AmenityFloorPresets.generateHotelLayout(plan, p, floor);
                break;
            case 'service':
                AmenityFloorPresets.generateServiceLayout(plan, p, floor);
                break;
            case 'storage':
                AmenityFloorPresets.generateStorageLayout(plan, p, floor);
                break;
            case 'vault':
                AmenityFloorPresets.generateVaultLayout(plan, p, floor);
                break;
            case 'carpark':
                AmenityFloorPresets.generateCarParkLayout(plan, p, floor);
                break;
            case 'lobby':
                AmenityFloorPresets.generateLobbyLayout(plan, p, floor);
                break;
            case 'endoftrip':
                AmenityFloorPresets.generateEndOfTripLayout(plan, p, floor);
                break;
            case 'fireservices':
                AmenityFloorPresets.generateFireServicesLayout(plan, p, floor);
                break;
            case 'office':
            default:
                // Standard office corridor layout
                plan.elements.push({
                    type: 'WALL',
                    layer: 'CORRIDOR',
                    points: [
                        { x: -coreSize/2 - corridorWidth, y: -coreSize/2 - corridorWidth },
                        { x:  coreSize/2 + corridorWidth, y: -coreSize/2 - corridorWidth },
                        { x:  coreSize/2 + corridorWidth, y:  coreSize/2 + corridorWidth },
                        { x: -coreSize/2 - corridorWidth, y:  coreSize/2 + corridorWidth },
                        { x: -coreSize/2 - corridorWidth, y: -coreSize/2 - corridorWidth }
                    ],
                    thickness: 0.1
                });
                break;
        }
        
        // Grid lines
        plan.grid = this.generateGrid(p);
        
        // Columns
        plan.elements.push(...this.generateColumnLayout(p));
        
        // Facade openings
        plan.elements.push(...this.generateFacadeOpenings(p, floor));

        // Add trade specific layers
        if (options.includeLayers) {
            if (options.includeLayers.includes('electrical')) {
                plan.elements.push(...this.generateElectricalLayout(p, floor));
            }
            if (options.includeLayers.includes('plumbing')) {
                plan.elements.push(...this.generatePlumbingLayout(p, floor));
            }
            if (options.includeLayers.includes('mechanical')) {
                plan.elements.push(...this.generateMechanicalLayout(p, floor));
            }
            if (options.includeLayers.includes('structural')) {
                plan.elements.push(...this.generateStructuralLayout(p, floor));
            }
            if (options.includeLayers.includes('fire')) {
                plan.elements.push(...this.generateFireLayout(p, floor));
            }
        }
        
        return plan;
    }

    generateTradeFloorPlan(level, trade) {
        const layerSets = {
            architectural: ['EXTERIOR', 'CORE', 'CORRIDOR', 'WINDOWS', 'DOORS'],
            structural: ['STRUCTURAL', 'COLUMN', 'BEAM', 'SLAB'],
            electrical: ['ELECTRICAL', 'LIGHTING', 'POWER', 'SWITCHBOARD'],
            plumbing: ['PLUMBING', 'PIPE', 'DRAIN', 'FIXTURE'],
            mechanical: ['MECHANICAL', 'DUCT', 'DIFFUSER', 'GRILLE'],
            fire: ['FIRE', 'SPRINKLER', 'HYDRANT', 'EXIT']
        };

        const layers = layerSets[trade] || layerSets.architectural;
        const fullPlan = this.generateFloorPlan(level, { includeLayers: [trade] });
        
        return {
            ...fullPlan,
            trade,
            elements: fullPlan.elements.filter(e => layers.includes(e.layer))
        };
    }

    generateElectricalLayout(p, _floor) {
        const elements = [];
        const gridSpacing = 3.0;

        // Lighting grid
        for (let x = -p.buildingWidth/2 + gridSpacing; x < p.buildingWidth/2; x += gridSpacing*2) {
            for (let y = -p.buildingDepth/2 + gridSpacing; y < p.buildingDepth/2; y += gridSpacing*2) {
                elements.push({
                    type: 'LIGHT',
                    layer: 'LIGHTING',
                    x, y,
                    fittingType: 'RECESSED_LED'
                });
            }
        }

        // Switchboard
        elements.push({
            type: 'SWITCHBOARD',
            layer: 'SWITCHBOARD',
            x: 0,
            y: 0
        });

        return elements;
    }

    generatePlumbingLayout(p, _floor) {
        const elements = [];
        const gridSpacing = 12.0;

        // Sanitary risers
        for (let i = 0; i < 4; i++) {
            elements.push({
                type: 'RISER',
                layer: 'PIPE',
                x: -4 + i * 2.5,
                y: -3,
                size: 0.2
            });
        }

        // Floor wastes - full grid distribution across entire floor
        for (let x = -p.buildingWidth/2 + gridSpacing/2; x < p.buildingWidth/2; x += gridSpacing) {
            for (let y = -p.buildingDepth/2 + gridSpacing/2; y < p.buildingDepth/2; y += gridSpacing) {
                elements.push({
                    type: 'FLOOR_WASTE',
                    layer: 'DRAIN',
                    x,
                    y,
                    diameter: 100
                });
            }
        }

        return elements;
    }

    generateMechanicalLayout(p, _floor) {
        const elements = [];

        // Diffuser grid
        for (let x = -p.buildingWidth/2 + 4; x < p.buildingWidth/2; x += 6) {
            for (let y = -p.buildingDepth/2 + 4; y < p.buildingDepth/2; y += 6) {
                elements.push({
                    type: 'DIFFUSER',
                    layer: 'DIFFUSER',
                    x, y,
                    size: 0.6
                });
            }
        }

        return elements;
    }

    generateStructuralLayout(p, _floor) {
        const elements = [];

        // Primary beams
        for (let x = -p.buildingWidth/2; x <= p.buildingWidth/2; x += p.facadeGridX) {
            elements.push({
                type: 'BEAM',
                layer: 'BEAM',
                points: [
                    { x, y: -p.buildingDepth/2 },
                    { x, y: p.buildingDepth/2 }
                ],
                depth: 0.6
            });
        }

        return elements;
    }

    generateFireLayout(p, _floor) {
        const elements = [];

        // Sprinkler grid
        for (let x = -p.buildingWidth/2 + 2; x < p.buildingWidth/2; x += 4) {
            for (let y = -p.buildingDepth/2 + 2; y < p.buildingDepth/2; y += 4) {
                elements.push({
                    type: 'SPRINKLER',
                    layer: 'SPRINKLER',
                    x, y
                });
            }
        }

        return elements;
    }

    generateGrid(p) {
        const grid = {
            xLines: [],
            yLines: [],
            labels: []
        };
        
        // X axis grid
        for (let x = -p.buildingWidth/2; x <= p.buildingWidth/2; x += p.facadeGridX) {
            grid.xLines.push(x);
            grid.labels.push({ position: x, axis: 'x' });
        }
        
        // Y axis grid
        for (let y = -p.buildingDepth/2; y <= p.buildingDepth/2; y += p.facadeGridY) {
            grid.yLines.push(y);
            grid.labels.push({ position: y, axis: 'y' });
        }
        
        return grid;
    }

    generateColumnLayout(p) {
        const columns = [];
        const spacingX = p.facadeGridX;
        const spacingY = p.facadeGridY;
        
        for (let x = -p.buildingWidth/2; x <= p.buildingWidth/2; x += spacingX) {
            for (let y = -p.buildingDepth/2; y <= p.buildingDepth/2; y += spacingY) {
                columns.push({
                    type: 'COLUMN',
                    x, y,
                    size: 0.6,
                    material: 'CONCRETE'
                });
            }
        }
        
        return columns;
    }

    generateFacadeOpenings(p, floor) {
        const openings = [];
        const gridX = p.facadeGridX;
        
        for (let x = -p.buildingWidth/2 + gridX/2; x < p.buildingWidth/2; x += gridX) {
            // North facade
            openings.push({
                type: 'WINDOW',
                facade: 'NORTH',
                x: x,
                y: -p.buildingDepth/2,
                width: gridX * 0.85,
                height: floor.height * 0.75
            });
            
            // South facade
            openings.push({
                type: 'WINDOW',
                facade: 'SOUTH',
                x: x,
                y: p.buildingDepth/2,
                width: gridX * 0.85,
                height: floor.height * 0.75
            });
        }
        
        return openings;
    }

    generateSection(cutPlane) {
        const p = this.building.parameters;
        
        return {
            type: 'SECTION',
            cutPlane,
            height: this.building.totalHeight,
            floors: this.building.floors.map(floor => ({
                level: floor.level,
                elevation: floor.elevation,
                height: floor.height,
                type: floor.type
            })),
            elements: [
                { type: 'SLAB', elevation: 0, thickness: 0.3 },
                { type: 'EXTERIOR_WALL', height: this.building.totalHeight }
            ],
            dimensions: {
                totalHeight: this.building.totalHeight,
                width: cutPlane === 'X' ? p.buildingDepth : p.buildingWidth
            }
        };
    }

    generateElevation(facade) {
        const p = this.building.parameters;
        
        return {
            type: 'ELEVATION',
            facade,
            dimensions: {
                width: facade === 'NORTH' || facade === 'SOUTH' ? p.buildingWidth : p.buildingDepth,
                height: this.building.totalHeight
            },
            grid: {
                horizontal: this.building.floors.map(f => f.elevation),
                vertical: facade === 'NORTH' || facade === 'SOUTH' 
                    ? Array.from({ length: Math.ceil(p.buildingWidth / p.facadeGridX) + 1 }, (_, i) => -p.buildingWidth/2 + i * p.facadeGridX)
                    : Array.from({ length: Math.ceil(p.buildingDepth / p.facadeGridY) + 1 }, (_, i) => -p.buildingDepth/2 + i * p.facadeGridY)
            },
            openings: this.building.floors.flatMap(floor => 
                this.generateFacadeOpenings(p, floor).filter(o => o.facade === facade)
            )
        };
    }

    exportToSVG(plan, _filename) {
        const scaleFactor = plan.scale / 1000;
        
        let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${plan.dimensions.width * scaleFactor * 1.2}mm" height="${plan.dimensions.depth * scaleFactor * 1.2}mm" 
     viewBox="0 0 ${plan.dimensions.width * scaleFactor * 1.2} ${plan.dimensions.depth * scaleFactor * 1.2}"
     xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(${plan.dimensions.width * scaleFactor * 0.1}, ${plan.dimensions.depth * scaleFactor * 1.1}) scale(1, -1)">`;
        
        // Grid
        plan.grid.xLines.forEach(x => {
            svg += `\n    <line x1="${(x + plan.dimensions.width/2) * scaleFactor}" y1="0" x2="${(x + plan.dimensions.width/2) * scaleFactor}" y2="${plan.dimensions.depth * scaleFactor}" stroke="#dddddd" stroke-width="0.1"/>`;
        });
        
        plan.grid.yLines.forEach(y => {
            svg += `\n    <line x1="0" y1="${(y + plan.dimensions.depth/2) * scaleFactor}" x2="${plan.dimensions.width * scaleFactor}" y2="${(y + plan.dimensions.depth/2) * scaleFactor}" stroke="#dddddd" stroke-width="0.1"/>`;
        });
        
        // Walls
        plan.elements.filter(e => e.type === 'WALL').forEach(wall => {
            const points = wall.points.map(p => `${(p.x + plan.dimensions.width/2) * scaleFactor},${(p.y + plan.dimensions.depth/2) * scaleFactor}`).join(' ');
            svg += `\n    <polyline points="${points}" fill="none" stroke="#000000" stroke-width="0.3"/>`;
        });
        
        // Columns
        plan.elements.filter(e => e.type === 'COLUMN').forEach(col => {
            const cx = (col.x + plan.dimensions.width/2) * scaleFactor;
            const cy = (col.y + plan.dimensions.depth/2) * scaleFactor;
            const size = col.size * scaleFactor;
            svg += `\n    <rect x="${cx - size/2}" y="${cy - size/2}" width="${size}" height="${size}" fill="#333333"/>`;
        });
        
        svg += `\n  </g>\n</svg>`;
        
        return svg;
    }
}