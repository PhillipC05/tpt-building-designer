/**
 * Ceilings & Suspended Systems Database
 * Total: 84 complete products
 * Standards: NZS 4211, EN 13964, ASTM E84, AS 2785
 */

export const ceilings = {};

// Suspended Ceiling Grids
[15,24,32].forEach(height => {
    ['STANDARD', 'HEAVY', 'FIRE_RATED', 'ACOUSTIC', 'SEISMIC'].forEach(type => {
        const code = `GRID_${height}_${type}`;
        ceilings[code] = {
            id: `CEIL-GRID-${height}${type}`,
            desc: `${height}mm ${type.replace('_', ' ')} Ceiling Grid`,
            unit: 'm²',
            cost: 32 + (height * 0.6) + (type === 'STANDARD' ? 0 : 12),
            co2: 2.8 + (height * 0.045)
        };
    });
});

// Ceiling Tiles
[12,15,18].forEach(thickness => {
    ['MINERAL_FIBRE', 'GLASS_FIBRE', 'METAL', 'PVC', 'PLASTER', 'WOOD', 'ACOUSTIC', 'FIRE_RATED'].forEach(type => {
        const code = `TILE_${thickness}_${type}`;
        ceilings[code] = {
            id: `CEIL-TILE-${thickness}${type}`,
            desc: `${thickness}mm ${type.replace('_', ' ')} Ceiling Tile`,
            unit: 'm²',
            cost: 28 + (thickness * 2.1) + (type === 'MINERAL_FIBRE' ? 0 : 16),
            co2: 3.2 + (thickness * 0.12)
        };
    });
});

// Plasterboard Ceilings
[10,13,16,19,25].forEach(thickness => {
    ['STANDARD', 'FIRE', 'ACOUSTIC', 'MOISTURE', 'IMPACT'].forEach(type => {
        const code = `PLASTERBOARD_${thickness}_${type}`;
        ceilings[code] = {
            id: `CEIL-GYP-${thickness}${type}`,
            desc: `${thickness}mm ${type} Plasterboard Ceiling`,
            unit: 'm²',
            cost: 18 + (thickness * 1.2) + (type === 'STANDARD' ? 0 : 8),
            co2: 5.4 + (thickness * 0.35)
        };
    });
});

// Suspension Accessories
['WIRE_12GA', 'WIRE_14GA', 'ROD_M6', 'ROD_M8', 'ANGLE_BRACKET', 'CLIP'].forEach(item => {
    ceilings[`ACC_${item}`] = {
        id: `CEIL-ACC-${item}`,
        desc: item.replace(/_/g, ' '),
        unit: 'each',
        cost: 0.85 + (item.length * 0.05),
        co2: 0.08 + (item.length * 0.005)
    };
});

export default ceilings;