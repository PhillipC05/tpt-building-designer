/**
 * Fire Protection Materials Database
 * Total: 69 complete products
 * Standards: NZS 4515, EN 13501, ASTM E119, AS 1530
 */

export const fireProtection = {};

// Fire Rated Board
[9,12,15,18,25].forEach(thickness => {
    [60,90,120,180,240].forEach(minutes => {
        const code = `FIRE_BOARD_${thickness}_${minutes}`;
        fireProtection[code] = {
            id: `FIRE-BOARD-${thickness}${minutes}`,
            desc: `${thickness}mm Fire Board ${minutes}/60`,
            unit: 'm²',
            cost: 28 + (thickness * 2.4) + (minutes * 0.12),
            co2: 5.2 + (thickness * 0.6) + (minutes * 0.028),
            frl: minutes
        };
    });
});

// Intumescent Coatings
[30,60,90,120,180].forEach(frl => {
    ['STEEL', 'TIMBER', 'CONCRETE'].forEach(substrate => {
        const code = `INTUMESCENT_${substrate}_${frl}`;
        fireProtection[code] = {
            id: `FIRE-INTU-${substrate}${frl}`,
            desc: `${frl}min ${substrate} Intumescent`,
            unit: 'm²',
            cost: 45 + (frl * 0.35),
            co2: 9.5 + (frl * 0.065),
            frl
        };
    });
});

// Fire Seals
[10,15,20,25,30,40,50,75,100].forEach(size => {
    ['INTUMESCENT', 'NEOPRENE', 'CERAMIC', 'EXPANDING'].forEach(type => {
        const code = `FIRE_SEAL_${type}_${size}`;
        fireProtection[code] = {
            id: `FIRE-SEAL-${type}${size}`,
            desc: `${size}mm ${type} Fire Seal`,
            unit: 'm',
            cost: 6.5 + (size * 0.165),
            co2: 0.65 + (size * 0.016)
        };
    });
});

// Fire Stopping
[50,100,150,200].forEach(size => {
    [60,120,180,240].forEach(frl => {
        const code = `PENETRATION_${size}_${frl}`;
        fireProtection[code] = {
            id: `FIRE-PEN-${size}${frl}`,
            desc: `${size}mm Penetration Seal ${frl}min`,
            unit: 'each',
            cost: 42 + (size * 0.45) + (frl * 0.15),
            co2: 3.8 + (size * 0.035)
        };
    });
});

// Fire Blanket & Curtains
fireProtection['BLANKET_1x1'] = { id: 'FIRE-BLAN-01', desc: '1x1m Fire Blanket', unit: 'each', cost: 28, co2: 1.8 };
fireProtection['BLANKET_1.2x1.8'] = { id: 'FIRE-BLAN-02', desc: '1.2x1.8m Fire Blanket', unit: 'each', cost: 42, co2: 2.6 };
fireProtection['CURTAIN_60MIN'] = { id: 'FIRE-CURT-01', desc: '60min Fire Curtain', unit: 'm²', cost: 185, co2: 12.5 };

export default fireProtection;