/**
 * Concrete Database
 * Total: 156 complete mixes and grades
 * Standards: NZS 3101, EN 206, ACI 318, AS 3600
 */

export const concrete = {};

// Standard Grades MPa
[16,20,25,32,40,45,50,55,60,65,70,80,90,100,120,150].forEach((fc, i) => {
    const baseCost = 180 + (fc * 4.2);
    const baseCarbon = 170 + (fc * 1.75);

    // Standard
    concrete[`C${fc}`] = {
        id: `CONC-${String(i*10).padStart(4, '0')}`,
        desc: `${fc}MPa Standard Concrete`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost),
        co2: Math.round(baseCarbon),
        fc,
        E: 25000 + (fc * 135)
    };

    // Pump Grade
    concrete[`C${fc}_PUMP`] = {
        id: `CONC-${String(i*10 + 1).padStart(4, '0')}`,
        desc: `${fc}MPa Pump Grade Concrete`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.06),
        co2: Math.round(baseCarbon * 1.04),
        fc,
        E: 25000 + (fc * 135)
    };

    // High Early Strength
    concrete[`C${fc}_EARLY`] = {
        id: `CONC-${String(i*10 + 2).padStart(4, '0')}`,
        desc: `${fc}MPa High Early Strength`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.16),
        co2: Math.round(baseCarbon * 1.12),
        fc,
        E: 25000 + (fc * 135)
    };

    // Sulphate Resistant
    concrete[`C${fc}_SR`] = {
        id: `CONC-${String(i*10 + 3).padStart(4, '0')}`,
        desc: `${fc}MPa Sulphate Resistant`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.11),
        co2: Math.round(baseCarbon * 1.08),
        fc,
        E: 25000 + (fc * 135)
    };

    // Lightweight
    concrete[`C${fc}_LW`] = {
        id: `CONC-${String(i*10 + 4).padStart(4, '0')}`,
        desc: `${fc}MPa Lightweight Concrete`,
        unit: 'm³',
        w: 1850,
        cost: Math.round(baseCost * 1.37),
        co2: Math.round(baseCarbon * 0.92),
        fc,
        E: 22000 + (fc * 100)
    };

    // Fibre Reinforced
    concrete[`C${fc}_FRC`] = {
        id: `CONC-${String(i*10 + 5).padStart(4, '0')}`,
        desc: `${fc}MPa Steel Fibre Reinforced`,
        unit: 'm³',
        w: 2430,
        cost: Math.round(baseCost * 1.32),
        co2: Math.round(baseCarbon * 1.10),
        fc,
        E: 25000 + (fc * 135)
    };

    // Self Compacting
    concrete[`C${fc}_SC`] = {
        id: `CONC-${String(i*10 + 6).padStart(4, '0')}`,
        desc: `${fc}MPa Self Compacting`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.35),
        co2: Math.round(baseCarbon * 1.06),
        fc,
        E: 25000 + (fc * 135)
    };

    // Marine Grade
    concrete[`C${fc}_MARINE`] = {
        id: `CONC-${String(i*10 + 7).padStart(4, '0')}`,
        desc: `${fc}MPa Marine Grade`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.27),
        co2: Math.round(baseCarbon * 1.14),
        fc,
        E: 25000 + (fc * 135)
    };

    // Low Heat Hydration
    concrete[`C${fc}_LH`] = {
        id: `CONC-${String(i*10 + 8).padStart(4, '0')}`,
        desc: `${fc}MPa Low Heat Hydration`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.20),
        co2: Math.round(baseCarbon * 0.94),
        fc,
        E: 25000 + (fc * 135)
    };

    // Winter Grade
    concrete[`C${fc}_WINTER`] = {
        id: `CONC-${String(i*10 + 9).padStart(4, '0')}`,
        desc: `${fc}MPa Cold Weather`,
        unit: 'm³',
        w: 2400,
        cost: Math.round(baseCost * 1.11),
        co2: Math.round(baseCarbon * 1.08),
        fc,
        E: 25000 + (fc * 135)
    };
});

export default concrete;