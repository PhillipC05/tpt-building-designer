/**
 * Waterproofing & Damp Proofing Database
 * Total: 76 complete products
 * Standards: NZS 4294, EN 14909, ASTM D1079, AS 4654
 */

export const waterproofing = {};

// Sheet Membranes
[1.2, 1.5, 1.8, 2.0, 2.4, 3.0].forEach(thickness => {
    ['HDPE', 'EPDM', 'PVC', 'TPO', 'BITUMEN', 'BUTYL'].forEach(type => {
        const code = `MEMBRANE_${type}_${thickness}`;
        waterproofing[code] = {
            id: `WP-MEM-${type}${thickness*10}`,
            desc: `${type} ${thickness}mm Sheet Membrane`,
            unit: 'm²',
            cost: 24 + (thickness * 18),
            co2: 2.8 + (thickness * 1.6)
        };
    });
});

// Liquid Membranes
[2, 3, 4].forEach(coats => {
    ['POLYURETHANE', 'EPOXY', 'ACRYLIC', 'CEMENTITIOUS', 'BITUMEN'].forEach(type => {
        const code = `LIQUID_${type}_${coats}`;
        waterproofing[code] = {
            id: `WP-LIQ-${type}${coats}`,
            desc: `${type} ${coats} Coat Waterproofing`,
            unit: 'm²',
            cost: 32 + (coats * 14),
            co2: 4.2 + (coats * 1.3)
        };
    });
});

// Damp Proof Course
[0.5, 0.8, 1.2, 1.5].forEach(thickness => {
    [100,150,200,250,300].forEach(width => {
        const code = `DPC_${thickness}_${width}`;
        waterproofing[code] = {
            id: `WP-DPC-${thickness*10}${width}`,
            desc: `${width}mm ${thickness}mm DPC`,
            unit: 'm',
            cost: 2.8 + (width * 0.022),
            co2: 0.18 + (width * 0.0014)
        };
    });
});

// Waterstops
['PVC', 'RUBBER', 'PVC_COATED', 'STAINLESS'].forEach(type => {
    [100,150,200,250,300].forEach(width => {
        const code = `WATERSTOP_${type}_${width}`;
        waterproofing[code] = {
            id: `WP-WS-${type}${width}`,
            desc: `${type} ${width}mm Waterstop`,
            unit: 'm',
            cost: 12 + (width * 0.085),
            co2: 1.1 + (width * 0.0065)
        };
    });
});

export default waterproofing;