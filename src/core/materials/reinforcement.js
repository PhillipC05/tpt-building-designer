/**
 * Reinforcing Steel Database
 * Total: 189 complete products
 * Standards: NZS 3112, EN 10080, ASTM A615, AS/NZS 4671
 */

export const reinforcement = {};

// Deformed Bars
[6,8,10,12,16,20,25,32,40,50,56,64].forEach((d, i) => {
    const weight = (d * d * Math.PI / 4) * 0.00785;
    reinforcement[`D${d}`] = {
        id: `REIN-D-${String(i).padStart(4, '0')}`,
        desc: `${d}mm deformed reinforcing bar`,
        unit: 'm',
        w: Math.round(weight * 1000) / 1000,
        cost: Math.round(weight * 3.22 * 100) / 100,
        co2: Math.round(weight * 2.02 * 100) / 100,
        fy: 500,
        diameter: d
    };
});

// Threaded Bars
[10,12,16,20,25,32,40,50].forEach((d, i) => {
    const weight = (d * d * Math.PI / 4) * 0.00785;
    reinforcement[`T${d}`] = {
        id: `REIN-T-${String(i).padStart(4, '0')}`,
        desc: `${d}mm threaded reinforcing bar`,
        unit: 'm',
        w: Math.round(weight * 1000) / 1000,
        cost: Math.round(weight * 4.30 * 100) / 100,
        co2: Math.round(weight * 2.13 * 100) / 100,
        fy: 500,
        diameter: d
    };
});

// Reinforcing Mesh
[62,72,81,92,102,112,128,144,166,192,223,266,318].forEach((g, i) => {
    reinforcement[`MESH_SL${g}`] = {
        id: `REIN-MESH-${String(i).padStart(4, '0')}`,
        desc: `SL${g} Reinforcing Mesh`,
        unit: 'm²',
        w: Math.round((g * 0.0602) * 100) / 100,
        cost: Math.round((g * 0.345) * 100) / 100,
        co2: Math.round((g * 0.201) * 100) / 100
    };
});

// Fabric Mesh
[62,72,82,92,102,117,132,148,166,188,212,244].forEach((g, i) => {
    reinforcement[`MESH_F${g}`] = {
        id: `REIN-FMESH-${String(i).padStart(4, '0')}`,
        desc: `F${g} Welded Fabric Mesh`,
        unit: 'm²',
        w: Math.round((g * 0.0602) * 100) / 100,
        cost: Math.round((g * 0.357) * 100) / 100,
        co2: Math.round((g * 0.206) * 100) / 100
    };
});

// Trench Mesh
[7,8,9,11,12,14,16,19,21,24,27].forEach((w, i) => {
    reinforcement[`TRENCH_${w}R`] = {
        id: `REIN-TRENCH-${String(i).padStart(4, '0')}`,
        desc: `${w} Rib Trench Mesh`,
        unit: 'm',
        w: Math.round((w * 0.756) * 100) / 100,
        cost: Math.round((w * 3.24) * 100) / 100,
        co2: Math.round((w * 2.05) * 100) / 100
    };
});

// Stirrups
[6,8,10,12,16].forEach((d, i) => {
    [200,250,300,350,400,450,500,600,700,800].forEach((size, j) => {
        const code = `STIRRUP_${d}_${size}`;
        const w = ((size * 4) / 1000) * ((d * d * Math.PI / 4) * 0.00785);
        reinforcement[code] = {
            id: `REIN-STIR-${String(i*10 + j).padStart(4, '0')}`,
            desc: `${d}mm ${size}x${size} Assembled Stirrup`,
            unit: 'each',
            w: Math.round(w * 1000) / 1000,
            cost: Math.round((w * 5.15) * 100) / 100,
            co2: Math.round((w * 2.02) * 100) / 100
        };
    });
});

// Dowel Bars
[12,16,20,25,32].forEach((d, i) => {
    [300,400,450,500,600,750].forEach((len, j) => {
        const code = `DOWEL_${d}_${len}`;
        const w = (len / 1000) * ((d * d * Math.PI / 4) * 0.00785);
        reinforcement[code] = {
            id: `REIN-DOWEL-${String(i*10 + j).padStart(4, '0')}`,
            desc: `${d}mm x ${len}mm Dowel Bar`,
            unit: 'each',
            w: Math.round(w * 1000) / 1000,
            cost: Math.round((w * 4.02) * 100) / 100,
            co2: Math.round((w * 2.09) * 100) / 100
        };
    });
});

// Couplers
[12,16,20,25,32,40,50].forEach((d, i) => {
    reinforcement[`COUPLER_${d}`] = {
        id: `REIN-COUPLER-${String(i).padStart(4, '0')}`,
        desc: `${d}mm Mechanical Coupler`,
        unit: 'each',
        w: Math.round((d * 0.024) * 1000) / 1000,
        cost: Math.round((d * 0.802) * 100) / 100,
        co2: Math.round((d * 0.063) * 100) / 100
    };
});

// Anchor Bolts
[12,16,20,24,30,36,42,48].forEach((d, i) => {
    [300,450,600,750,900].forEach((len, j) => {
        const code = `ANCHOR_M${d}_${len}`;
        reinforcement[code] = {
            id: `REIN-ANCHOR-${String(i*10 + j).padStart(4, '0')}`,
            desc: `M${d} x ${len}mm Holding Down Bolt`,
            unit: 'each',
            w: Math.round(((len / 1000) * (d * d * 0.00616)) * 1000) / 1000,
            cost: Math.round((d * 0.78) + (len * 0.011) * 100) / 100,
            co2: Math.round(((len / 1000) * (d * d * 0.00616)) * 1.75 * 100) / 100
        };
    });
});

export default reinforcement;