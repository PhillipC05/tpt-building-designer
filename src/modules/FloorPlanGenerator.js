/**
 * TPT Building Designer - Floor Plan Generator
 * Automatic architectural floor plan, section and elevation generation
 */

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
        
        // Core walls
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
            thickness: 0.4
        });
        
        // Grid lines
        plan.grid = this.generateGrid(p);
        
        // Columns
        plan.elements.push(...this.generateColumnLayout(p));
        
        // Facade openings
        plan.elements.push(...this.generateFacadeOpenings(p, floor));
        
        return plan;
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

    exportToSVG(plan, filename) {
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