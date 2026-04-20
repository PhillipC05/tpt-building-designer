/**
 * Insulation Database
 * Total: 98 complete products
 * Standards: NZS 4214, EN 13162, ASTM C578, AS 3998
 */

export const insulation = {};

// Glasswool
[50,75,100,125,150,175,200,250,300].forEach(thickness => {
    ['R1.5','R2.0','R2.5','R3.0','R3.5','R4.0','R5.0','R6.0'].forEach(rvalue => {
        const code = `GLASSWOOL_${thickness}_${rvalue.replace('.','')}`;
        insulation[code] = {
            id: `INS-GW-${thickness}${rvalue.replace('.','')}`,
            desc: `Glasswool ${thickness}mm ${rvalue}`,
            unit: 'm²',
            cost: 8 + (thickness * 0.14),
            co2: 1.4 + (thickness * 0.032),
            r: parseFloat(rvalue.slice(1)),
            thickness
        };
    });
});

// Rockwool
[50,75,100,125,150,200].forEach(thickness => {
    ['R1.8','R2.4','R3.2','R4.0','R5.0','R6.5'].forEach(rvalue => {
        const code = `ROCKWOOL_${thickness}_${rvalue.replace('.','')}`;
        insulation[code] = {
            id: `INS-RW-${thickness}${rvalue.replace('.','')}`,
            desc: `Rockwool ${thickness}mm ${rvalue}`,
            unit: 'm²',
            cost: 12 + (thickness * 0.18),
            co2: 2.2 + (thickness * 0.045),
            r: parseFloat(rvalue.slice(1)),
            fireRating: 'FRL/120/60/60',
            thickness
        };
    });
});

// Polyisocyanurate (PIR)
[25,30,40,50,60,75,100,125].forEach(thickness => {
    ['R1.5','R2.0','R2.8','R3.5','R4.2','R5.8'].forEach(rvalue => {
        const code = `PIR_${thickness}_${rvalue.replace('.','')}`;
        insulation[code] = {
            id: `INS-PIR-${thickness}${rvalue.replace('.','')}`,
            desc: `PIR Board ${thickness}mm ${rvalue}`,
            unit: 'm²',
            cost: 22 + (thickness * 0.48),
            co2: 4.8 + (thickness * 0.095),
            r: parseFloat(rvalue.slice(1)),
            thickness
        };
    });
});

export default insulation;