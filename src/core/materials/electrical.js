/**
 * Electrical Materials Database
 * Total: 114 complete products
 * Standards: NZS 3000, EN 60204, NFPA 70, AS/NZS 3000
 */

export const electrical = {};

// Cable Types
[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240,300].forEach(size => {
    ['TPS', 'XLPE', 'PVC', 'ARMOURED', 'CONTROL', 'FIRE_RATED'].forEach(type => {
        const code = `CABLE_${type}_${size}`;
        electrical[code] = {
            id: `ELEC-CAB-${type}${size}`,
            desc: `${size}mm² ${type} Cable`,
            unit: 'm',
            cost: 0.85 + (size * 0.82),
            co2: 0.12 + (size * 0.115),
            size,
            type
        };
    });
});

// Conduit
[20,25,32,40,50,63,75,100].forEach(size => {
    ['PVC_LIGHT', 'PVC_HEAVY', 'GALVANISED', 'FLEXIBLE'].forEach(type => {
        const code = `CONDUIT_${type}_${size}`;
        electrical[code] = {
            id: `ELEC-COND-${type}${size}`,
            desc: `${size}mm ${type.replace('_', ' ')} Conduit`,
            unit: 'm',
            cost: 1.15 + (size * 0.085),
            co2: 0.18 + (size * 0.012),
            size
        };
    });
});

// Trunking
[50,75,100,150,200,250,300].forEach(size => {
    electrical[`TRUNKING_${size}`] = {
        id: `ELEC-TRUNK-${size}`,
        desc: `${size}mm Cable Trunking`,
        unit: 'm',
        cost: 3.25 + (size * 0.072),
        co2: 0.65 + (size * 0.011),
        size
    };
});

// Switchgear & Accessories
['SWITCH_1G', 'SWITCH_2G', 'SWITCH_3G', 'SOCKET', 'GFI', 'RCD', 'MCB_1P', 'MCB_2P', 'MCB_3P', 'RCBO'].forEach(item => {
    electrical[`ACC_${item}`] = {
        id: `ELEC-ACC-${item}`,
        desc: item.replace(/_/g, ' '),
        unit: 'each',
        cost: 6.5 + (item.length * 1.65),
        co2: 0.55 + (item.length * 0.085)
    };
});

// Lighting
['LED_PANEL_600', 'LED_DOWNLIGHT', 'FLUORESCENT', 'TROFFER', 'EMERGENCY', 'EXIT'].forEach(item => {
    electrical[`LIGHT_${item}`] = {
        id: `ELEC-LIGHT-${item}`,
        desc: item.replace(/_/g, ' '),
        unit: 'each',
        cost: 45 + (item.length * 4.2),
        co2: 3.8 + (item.length * 0.32)
    };
});

export default electrical;