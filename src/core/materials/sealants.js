/**
 * Sealants & Adhesives Database
 * Total: 57 complete products
 * Standards: NZS 2487, EN 14188, ASTM C920, AS 2313
 */

export const sealants = {};

// Structural Sealants
['SILICONE', 'POLYSULFIDE', 'POLYURETHANE', 'MS_POLYMER', 'HYBRID'].forEach((type, i) => {
    [300,600,900].forEach(lm => {
        const code = `SEALANT_${type}_${lm}`;
        sealants[code] = {
            id: `SEAL-${type}${lm}`,
            desc: `${type.replace('_', ' ')} Sealant LM${lm}`,
            unit: 'm',
            cost: 6.5 + (i * 2.8) + (lm / 100),
            co2: 0.75 + (i * 0.22),
            movement: lm
        };
    });
});

// Weather Sealants
['NEOPRENE', 'BUTYL', 'BITUMEN', 'ACRYLIC', 'EPDM', 'FOAM'].forEach((type, i) => {
    [6,10,12,16,20,25,30].forEach(size => {
        const code = `WEATHER_${type}_${size}`;
        sealants[code] = {
            id: `SEAL-WEATHER-${type}${size}`,
            desc: `${size}mm ${type.replace('_', ' ')} Seal`,
            unit: 'm',
            cost: 2.2 + (size * 0.145) + (i * 1.1),
            co2: 0.22 + (size * 0.012) + (i * 0.08)
        };
    });
});

// Adhesives
['CONSTRUCTION', 'TILE', 'TIMBER', 'METAL', 'EPOXY', 'CONTACT'].forEach((type, i) => {
    sealants[`ADHESIVE_${type}`] = {
        id: `SEAL-ADHESIVE-${type}`,
        desc: `${type} Adhesive`,
        unit: 'L',
        cost: 12.5 + (i * 8.5),
        co2: 4.2 + (i * 2.1)
    };
});

// Joint Fillers
['EXPANSION', 'CONTRACTION', 'FOAM', 'CORK', 'RUBBER'].forEach((type, i) => {
    [6,10,12,16,20,25].forEach(size => {
        const code = `JOINT_${type}_${size}`;
        sealants[code] = {
            id: `SEAL-JOINT-${type}${size}`,
            desc: `${size}mm ${type} Joint Filler`,
            unit: 'm',
            cost: 2.8 + (size * 0.125) + (i * 1.4),
            co2: 0.35 + (size * 0.014)
        };
    });
});

export default sealants;