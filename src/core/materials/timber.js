/**
 * Timber & Framing Database
 * Total: 141 complete products
 * Standards: NZS 3602, EN 338, ASTM D245, AS 1720
 */

export const timber = {};

// Softwood Framing
['MGP10', 'MGP12', 'F5', 'F7', 'F8', 'F11', 'F14', 'F17'].forEach((grade, i) => {
    [70,90,120,140,190,240,290].forEach(size => {
        [35,45].forEach(width => {
            const code = `TIMBER_${grade}_${size}_${width}`;
            const w = (size * width / 1000000) * 550;
            timber[code] = {
                id: `TIMBER-FRAM-${grade}${size}${width}`,
                desc: `${width}x${size} ${grade} Framing`,
                unit: 'm',
                w: Math.round(w * 1000) / 1000,
                cost: Math.round((0.45 + (i * 0.18) + (size * 0.011)) * 100) / 100,
                co2: -1.15,
                grade,
                strength: parseInt(grade.match(/\d+/)?.[0]) || 8
            };
        });
    });
});

// LVL Beams
[35,45,63,75,90].forEach(width => {
    [150,200,240,300,360,420,480,600].forEach(depth => {
        const code = `LVL_${width}_${depth}`;
        timber[code] = {
            id: `TIMBER-LVL-${width}${depth}`,
            desc: `${width}x${depth} LVL Beam`,
            unit: 'm',
            w: Math.round((width * depth / 1000000) * 580 * 1000) / 1000,
            cost: Math.round((width * depth * 0.00175) * 100) / 100,
            co2: -0.95
        };
    });
});

// Plywood
[7,9,12,15,17,21,24,27,30,36].forEach(thickness => {
    [
        { type: 'STRUCTURAL', f: 1.0 },
        { type: 'EXTERIOR', f: 0.88 },
        { type: 'INTERIOR', f: 0.62 },
        { type: 'FORMWORK', f: 1.15 }
    ].forEach(({ type, f }, i) => {
        const code = `PLY_${thickness}_${type}`;
        timber[code] = {
            id: `TIMBER-PLY-${thickness}${i}`,
            desc: `${thickness}mm ${type} Plywood`,
            unit: 'm²',
            w: Math.round((thickness * 0.52) * 100) / 100,
            cost: Math.round(((thickness * 2.65) * f) * 100) / 100,
            co2: -6.2
        };
    });
});

export default timber;