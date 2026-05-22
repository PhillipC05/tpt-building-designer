/**
 * TPT Building Designer - Construction Programme Gantt Generator
 * Automated construction programme scheduling and Gantt chart generation
 */

export class ConstructionProgrammeGanttGenerator {

    static generateProgramme(building) {
        const p = building.parameters;
        const activities = [];
        
        // Phase 1: Site Preparation & Groundworks
        activities.push({
            id: 'SITE_PREP',
            name: 'Site Establishment & Preparation',
            duration: 14,
            startDay: 0,
            phase: 'PRE_CONSTRUCTION',
            predecessors: [],
            resources: { labour: 8, plant: 2 },
            criticalPath: true
        });

        // Phase 2: Foundations & Piling
        activities.push({
            id: 'PILING',
            name: 'Piling Installation',
            duration: 7 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300),
            startDay: 14,
            phase: 'GROUNDWORKS',
            predecessors: ['SITE_PREP'],
            resources: { labour: 12, plant: 4 },
            criticalPath: true
        });

        activities.push({
            id: 'GROUND_BEAM',
            name: 'Ground Beams & Pile Caps',
            duration: 14,
            startDay: 21 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300),
            phase: 'GROUNDWORKS',
            predecessors: ['PILING'],
            resources: { labour: 15, plant: 3 },
            criticalPath: true
        });

        // Phase 3: Superstructure
        const floorCycleTime = 10; // Typical 10 day floor cycle
        
        for (let floor = 0; floor < p.numberOfFloors; floor++) {
            activities.push({
                id: `FLOOR_${floor}`,
                name: `Floor ${floor + 1} Structure`,
                duration: floorCycleTime,
                startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (floor * floorCycleTime),
                phase: 'SUPERSTRUCTURE',
                predecessors: floor > 0 ? [`FLOOR_${floor-1}`] : ['GROUND_BEAM'],
                floor: floor,
                resources: { labour: 22, plant: 2, crane: 1 },
                criticalPath: true
            });
        }

        // Phase 4: Facade Installation
        activities.push({
            id: 'FACADE',
            name: 'Facade Installation',
            duration: 14 + p.numberOfFloors * 4,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (3 * floorCycleTime),
            phase: 'ENVELOPE',
            predecessors: [`FLOOR_${Math.min(2, p.numberOfFloors - 1)}`],
            resources: { labour: 18, plant: 1 },
            criticalPath: true
        });

        // Phase 5: MEP Services
        activities.push({
            id: 'MEP_FIRST_FIX',
            name: 'MEP First Fix',
            duration: 21 + p.numberOfFloors * 5,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (5 * floorCycleTime),
            phase: 'SERVICES',
            predecessors: [`FLOOR_${Math.min(4, p.numberOfFloors - 1)}`],
            resources: { labour: 30, plant: 0 },
            criticalPath: false
        });

        activities.push({
            id: 'MEP_SECOND_FIX',
            name: 'MEP Second Fix & Commissioning',
            duration: 28,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (p.numberOfFloors * floorCycleTime) + 14,
            phase: 'SERVICES',
            predecessors: ['MEP_FIRST_FIX', 'FACADE'],
            resources: { labour: 25 },
            criticalPath: true
        });

        // Phase 6: Finishes
        activities.push({
            id: 'INTERNAL_FINISHES',
            name: 'Internal Finishes',
            duration: 42 + p.numberOfFloors * 3,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (p.numberOfFloors * floorCycleTime) + 7,
            phase: 'FINISHES',
            predecessors: [`FLOOR_${p.numberOfFloors - 1}`],
            resources: { labour: 45 },
            criticalPath: true
        });

        // Phase 7: External Works
        activities.push({
            id: 'EXTERNAL_WORKS',
            name: 'External Works & Landscaping',
            duration: 28,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (p.numberOfFloors * floorCycleTime),
            phase: 'EXTERNAL',
            predecessors: ['PILING'],
            resources: { labour: 12, plant: 3 },
            criticalPath: false
        });

        // Phase 8: Handover
        activities.push({
            id: 'COMMISSIONING',
            name: 'Commissioning & Snagging',
            duration: 21,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (p.numberOfFloors * floorCycleTime) + 70,
            phase: 'HANDOVER',
            predecessors: ['MEP_SECOND_FIX', 'INTERNAL_FINISHES'],
            resources: { labour: 15 },
            criticalPath: true
        });

        activities.push({
            id: 'HANDOVER',
            name: 'Practical Completion & Handover',
            duration: 7,
            startDay: 35 + Math.ceil((p.buildingWidth * p.buildingDepth) / 300) + (p.numberOfFloors * floorCycleTime) + 91,
            phase: 'HANDOVER',
            predecessors: ['COMMISSIONING', 'EXTERNAL_WORKS'],
            resources: { labour: 5 },
            criticalPath: true
        });

        // Calculate total project duration
        const totalDuration = Math.max(...activities.map(a => a.startDay + a.duration));

        return {
            projectId: building.id,
            totalDays: totalDuration,
            totalWeeks: Math.ceil(totalDuration / 7),
            activities: activities,
            criticalPathDuration: activities.filter(a => a.criticalPath).reduce((sum, a) => sum + a.duration, 0),
            peakLabour: Math.max(...activities.map(a => a.resources.labour)),
            phases: [
                'PRE_CONSTRUCTION', 'GROUNDWORKS', 'SUPERSTRUCTURE',
                'ENVELOPE', 'SERVICES', 'FINISHES', 'EXTERNAL', 'HANDOVER'
            ]
        };
    }

    static generateGanttChart(programme, width, height) {
        const totalDays = programme.totalDays;
        const dayWidth = width / totalDays;
        const rowHeight = 30;
        const headerHeight = 50;
        
        let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Background
        svg += `<rect width="${width}" height="${height}" fill="#ffffff"/>`;
        
        // Week grids
        for (let week = 0; week <= programme.totalWeeks; week++) {
            const x = week * 7 * dayWidth + 60;
            svg += `<line x1="${x}" y1="${headerHeight}" x2="${x}" y2="${height}" stroke="#eee" stroke-width="1"/>`;
        }

        // Phase colors
        const phaseColors = {
            PRE_CONSTRUCTION: '#9E9E9E',
            GROUNDWORKS: '#795548',
            SUPERSTRUCTURE: '#F44336',
            ENVELOPE: '#2196F3',
            SERVICES: '#FF9800',
            FINISHES: '#4CAF50',
            EXTERNAL: '#8BC34A',
            HANDOVER: '#607D8B'
        };

        // Activities
        programme.activities.forEach((activity, idx) => {
            const y = headerHeight + idx * rowHeight;
            const barX = 60 + activity.startDay * dayWidth;
            const barWidth = activity.duration * dayWidth;
            
            svg += `<rect x="${barX}" y="${y + 5}" width="${barWidth}" height="20" rx="3" fill="${phaseColors[activity.phase]}" opacity="${activity.criticalPath ? 1 : 0.6}"/>`;
            
            svg += `<text x="55" y="${y + 19}" text-anchor="end" font-family="sans-serif" font-size="11" fill="#333">${activity.name}</text>`;
        });

        // Header
        svg += `<text x="${width/2}" y="25" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold">Construction Programme</text>`;
        svg += `<text x="${width/2}" y="42" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#666">Total Duration: ${programme.totalWeeks} weeks</text>`;

        svg += `</svg>`;
        
        return svg;
    }

    static exportToCSV(programme) {
        let csv = "Activity ID,Activity Name,Start Day,Duration (days),Phase,Critical Path\n";
        
        programme.activities.forEach(activity => {
            csv += `${activity.id},"${activity.name}",${activity.startDay},${activity.duration},${activity.phase},${activity.criticalPath}\n`;
        });
        
        return csv;
    }
}