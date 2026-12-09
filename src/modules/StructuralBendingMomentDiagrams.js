/**
 * TPT Building Designer - Structural Bending Moment Diagrams
 * Calculation and visualization module for structural bending moments
 */

export class StructuralBendingMomentDiagrams {

    static calculateBeamBendingMoments(beamLength, loadDistribution, supports) {
        const segments = 100;
        const results = [];
        
        // Calculate reactions
        const totalLoad = loadDistribution.reduce((sum, load) => sum + load.magnitude * (load.end - load.start), 0);
        
        // Simple support reaction calculation
        const reactionA = totalLoad * 0.5;
        const _reactionB = totalLoad * 0.5;

        for (let i = 0; i <= segments; i++) {
            const x = (i / segments) * beamLength;
            
            // Calculate shear force at position x
            let shear = reactionA;
            let moment = 0;
            
            loadDistribution.forEach(load => {
                if (x > load.start) {
                    const loadLength = Math.min(x, load.end) - load.start;
                    shear -= load.magnitude * loadLength;
                    moment += load.magnitude * loadLength * (x - load.start - loadLength / 2);
                }
            });
            
            moment = reactionA * x - moment;
            
            results.push({
                position: x,
                shearForce: shear,
                bendingMoment: moment,
                deflection: this.calculateDeflection(x, beamLength, moment)
            });
        }
        
        return {
            beamLength,
            points: results,
            maxMoment: Math.max(...results.map(r => Math.abs(r.bendingMoment))),
            maxShear: Math.max(...results.map(r => Math.abs(r.shearForce))),
            supports: supports
        };
    }

    static calculateDeflection(x, L, moment) {
        // Simple deflection approximation using Euler-Bernoulli beam theory
        const E = 25e9; // Concrete modulus of elasticity
        const I = 0.00035; // Typical I for 300x600 beam
        
        return (moment * x * (L - x)) / (8 * E * I);
    }

    static generateSlabBendingMoments(buildingParameters, floorIndex) {
        const p = buildingParameters;
        const gridSize = 6.0;
        
        const gridX = Math.ceil(p.buildingWidth / gridSize);
        const gridY = Math.ceil(p.buildingDepth / gridSize);
        
        const momentDiagram = [];
        
        for (let gx = 0; gx < gridX; gx++) {
            for (let gy = 0; gy < gridY; gy++) {
                const x = -p.buildingWidth/2 + gridSize/2 + gx * gridSize;
                const y = -p.buildingDepth/2 + gridSize/2 + gy * gridSize;
                
                // 2D bending moment parabola
                const distFromEdge = Math.min(x + p.buildingWidth/2, p.buildingWidth/2 - x, y + p.buildingDepth/2, p.buildingDepth/2 - y);
                const moment = 45 * (1 - Math.pow((distFromEdge / (p.buildingWidth/2)), 2));
                
                momentDiagram.push({
                    x, y,
                    moment,
                    reinforcement: Math.ceil(moment / 250) * 200,
                    rebarDiameter: moment > 35 ? 20 : 16,
                    spacing: moment > 35 ? 150 : 200
                });
            }
        }
        
        return {
            floor: floorIndex,
            gridSize,
            moments: momentDiagram,
            maxPositiveMoment: Math.max(...momentDiagram.map(m => m.moment)),
            columnPositions: this.calculateColumnPositions(p)
        };
    }

    static calculateColumnPositions(p) {
        const positions = [];
        const spacing = 6.0;
        
        for (let x = -p.buildingWidth/2 + spacing; x < p.buildingWidth/2; x += spacing) {
            for (let y = -p.buildingDepth/2 + spacing; y < p.buildingDepth/2; y += spacing) {
                positions.push({ x, y, size: 0.45, load: p.totalWeight / ((p.buildingWidth/spacing) * (p.buildingDepth/spacing)) });
            }
        }
        
        return positions;
    }

    static generateColumnAxialLoads(building, floorIndex) {
        const columns = this.calculateColumnPositions(building.parameters);
        
        return columns.map(col => ({
            ...col,
            axialLoad: col.load * (building.parameters.numberOfFloors - floorIndex),
            utilisation: (col.load * (building.parameters.numberOfFloors - floorIndex)) / 4500,
            requiredArea: (col.load * (building.parameters.numberOfFloors - floorIndex)) / 25e6
        }));
    }

    static renderDiagramSVG(diagramData, width, height) {
        const maxValue = diagramData.maxMoment;
        const scale = (height * 0.4) / maxValue;
        
        let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Axis
        svg += `<line x1="50" y1="${height/2}" x2="${width-50}" y2="${height/2}" stroke="#333" stroke-width="2"/>`;
        
        // Moment curve
        svg += `<path d="M 50 ${height/2}`;
        
        diagramData.points.forEach((point, idx) => {
            const x = 50 + (idx / diagramData.points.length) * (width - 100);
            const y = height/2 - point.bendingMoment * scale;
            svg += ` L ${x} ${y}`;
        });
        
        svg += `" fill="rgba(66, 133, 244, 0.3)" stroke="#4285F4" stroke-width="2"/>`;
        
        // Labels
        svg += `<text x="${width/2}" y="30" text-anchor="middle" font-family="sans-serif" font-size="14">Bending Moment Diagram</text>`;
        svg += `<text x="${width/2}" y="${height - 20}" text-anchor="middle" font-family="sans-serif" font-size="12">Max Moment: ${diagramData.maxMoment.toFixed(1)} kN⋅m</text>`;
        
        svg += `</svg>`;
        
        return svg;
    }
}