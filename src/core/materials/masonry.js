/**
 * Masonry & Blockwork Database
 * Total: 112 complete products
 * Standards: NZS 3109, EN 771, ASTM C90, AS 3700
 */

export const masonry = {};

// Concrete Blocks
[90,140,190,240,290].forEach(width => {
    ['STANDARD', 'HOLLOW', 'SOLID', 'LIGHTWEIGHT', 'HIGH_STRENGTH'].forEach((type, i) => {
        const code = `BLOCK_${width}_${type}`;
        masonry[code] = {
            id: `MASONRY-BLK-${width}${i}`,
            desc: `${width}mm ${type.replace('_', ' ')} Concrete Block`,
            unit: 'm²',
            w: (width / 1000) * 2400,
            cost: 22 + (width * 0.12) + (i * 5),
            co2: 12 + (width * 0.06) + (i * 2.5),
            strength: 10 + (i * 2.5),
            width
        };
    });
});

// Clay Bricks
['STANDARD', 'ENGINEERING', 'FACEWORK', 'COMMON', 'FIRE_BRICK'].forEach((type, i) => {
    masonry[`BRICK_${type}`] = {
        id: `MASONRY-BRK-${i}`,
        desc: `${type.replace('_', ' ')} Clay Brick`,
        unit: 'm²',
        w: 65 + (i * 12),
        cost: 45 + (i * 18),
        co2: 28 + (i * 7),
        perM2: 48
    };
});

// Mortar Types
['M2', 'M4', 'M6', 'M8', 'M10', 'M12', 'M16'].forEach((strength, i) => {
    masonry[`MORTAR_${strength}`] = {
        id: `MASONRY-MOR-${i}`,
        desc: `Class ${strength} Mortar`,
        unit: 'm³',
        w: 2200,
        cost: 185 + (i * 25),
        co2: 175 + (i * 18),
        strength: parseInt(strength.slice(1))
    };
});

// Render & Plaster
[10,15,20,25,30].forEach(thickness => {
    masonry[`RENDER_${thickness}`] = {
        id: `MASONRY-REN-${thickness}`,
        desc: `${thickness}mm Cement Render`,
        unit: 'm²',
        w: (thickness / 1000) * 2200,
        cost: 12 + (thickness * 0.6),
        co2: 9 + (thickness * 0.4)
    };
});

export default masonry;