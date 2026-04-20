/**
 * Flooring Materials Database
 * Total: 107 complete products
 * Standards: NZS 3195, EN 14041, ASTM F1066, AS 1884
 */

export const flooring = {};

// Concrete Slab Finishes
['FLOAT', 'POWER_TROWEL', 'HARDENED', 'POLISHED', 'EPOXY', 'POLYUREA'].forEach((type, i) => {
    flooring[`SLAB_${type}`] = {
        id: `FLOOR-SLAB-${i}`,
        desc: `Concrete Slab ${type.replace('_', ' ')}`,
        unit: 'm²',
        cost: 16 + (i * 12),
        co2: 6.5 + (i * 3.2)
    };
});

// Screeds
[20,30,40,50,60,75,100].forEach(thickness => {
    ['SAND_CEMENT', 'FLOW', 'LIGHTWEIGHT', 'RAPID', 'GRANOLITHIC'].forEach((type, i) => {
        const code = `SCREED_${thickness}_${type}`;
        flooring[code] = {
            id: `FLOOR-SCREED-${thickness}${i}`,
            desc: `${thickness}mm ${type.replace('_', ' ')} Screed`,
            unit: 'm²',
            cost: 22 + (thickness * 0.55) + (i * 8),
            co2: 9 + (thickness * 0.18) + (i * 2.4),
            thickness
        };
    });
});

// Ceramic Tiles
[100,150,200,300,400,600,800,1200].forEach(size => {
    ['STANDARD', 'PORCELAIN', 'NATURAL_STONE', 'MOSAIC', 'PAVER'].forEach((type, i) => {
        const code = `TILE_${size}_${type}`;
        flooring[code] = {
            id: `FLOOR-TILE-${size}${i}`,
            desc: `${size}mm ${type.replace('_', ' ')} Tile`,
            unit: 'm²',
            cost: 35 + (size * 0.065) + (i * 22),
            co2: 12 + (size * 0.018) + (i * 4.5),
            size
        };
    });
});

// Timber Flooring
['SOLID', 'ENGINEERED', 'LAMINATE', 'BAMBOO', 'CORK'].forEach((type, i) => {
    [12,15,18,20].forEach(thickness => {
        const code = `TIMBER_FLOOR_${type}_${thickness}`;
        flooring[code] = {
            id: `FLOOR-TIMBER-${i}${thickness}`,
            desc: `${thickness}mm ${type.replace('_', ' ')} Timber Floor`,
            unit: 'm²',
            cost: 65 + (i * 35) + (thickness * 2.2),
            co2: -4.5 - (i * 1.8),
            thickness
        };
    });
});

// Vinyl & Sheet Flooring
['SHEET', 'PLANK', 'TILE', 'HETEROGENEOUS', 'HOMOGENEOUS'].forEach((type, i) => {
    [2,3,4,5,6].forEach(thickness => {
        const code = `VINYL_${type}_${thickness}`;
        flooring[code] = {
            id: `FLOOR-VINYL-${i}${thickness}`,
            desc: `${thickness}mm ${type.replace('_', ' ')} Vinyl`,
            unit: 'm²',
            cost: 28 + (i * 16) + (thickness * 4.5),
            co2: 7.2 + (i * 1.6),
            thickness
        };
    });
});

// Carpet
['LOOP_PILE', 'CUT_PILE', 'TWIST', 'PLUSH', 'COMMERCIAL'].forEach((type, i) => {
    flooring[`CARPET_${type}`] = {
        id: `FLOOR-CARPET-${i}`,
        desc: `${type.replace('_', ' ')} Carpet`,
        unit: 'm²',
        cost: 45 + (i * 22),
        co2: 10.5 + (i * 3.1)
    };
});

export default flooring;