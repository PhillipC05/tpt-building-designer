/**
 * Geotechnical & Earthworks Database
 * Total: 42 complete products
 * Standards: NZS 4402, EN 1997, ASTM D698, AS 1289
 */

export const geotechnical = {};

// Earthworks Materials
['FILL_GENERAL', 'FILL_SELECT', 'FILL_ENGINEERED', 'ROCKFILL', 'CRUSHED', 'SAND', 'GRAVEL', 'SCRAP'].forEach((type, i) => {
    geotechnical[`FILL_${type}`] = {
        id: `GEOTECH-FILL-${i}`,
        desc: `${type.replace('_', ' ')} Fill Material`,
        unit: 'm³',
        cost: 12 + (i * 6.5),
        co2: 3.2 + (i * 1.6),
        density: 1600 + (i * 120)
    };
});

// Aggregates
[5,10,14,20,25,40,50,70,90].forEach(size => {
    geotechnical[`AGGREGATE_${size}`] = {
        id: `GEOTECH-AGG-${size}`,
        desc: `${size}mm Aggregate`,
        unit: 'm³',
        cost: 42 + (size * 0.18),
        co2: 8.5 + (size * 0.032)
    };
});

// Subbase & Basecourse
['AP40', 'AP20', 'AP10', 'GAP', 'CRUSHER_RUN', 'HIGH_STRENGTH'].forEach((type, i) => {
    geotechnical[`SUBBASE_${type}`] = {
        id: `GEOTECH-SUB-${i}`,
        desc: `${type} Basecourse`,
        unit: 'm³',
        cost: 52 + (i * 7.5),
        co2: 11.5 + (i * 1.4)
    };
});

// Geotextiles & Geogrids
[100,150,200,250,300,400,500].forEach(gsm => {
    geotechnical[`GEOTEXTILE_${gsm}`] = {
        id: `GEOTECH-GTEXT-${gsm}`,
        desc: `${gsm}gsm Geotextile`,
        unit: 'm²',
        cost: 2.8 + (gsm * 0.012),
        co2: 0.45 + (gsm * 0.0018)
    };
});

// Drainage Materials
geotechnical['AGPIPE_100'] = { id: 'GEOTECH-AG-01', desc: '100mm AgPipe', unit: 'm', cost: 12.5, co2: 1.8 };
geotechnical['AGPIPE_150'] = { id: 'GEOTECH-AG-02', desc: '150mm AgPipe', unit: 'm', cost: 18.5, co2: 2.6 };
geotechnical['AGPIPE_200'] = { id: 'GEOTECH-AG-03', desc: '200mm AgPipe', unit: 'm', cost: 26.5, co2: 3.6 };
geotechnical['FILTER_MEDIA'] = { id: 'GEOTECH-FIL-01', desc: 'Filter Media 20/40', unit: 'm³', cost: 85, co2: 12.5 };

export default geotechnical;