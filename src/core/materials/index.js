/**
 * Complete Construction Materials Database Index
 * 
 * All materials imported from individual category files
 * Total Materials: 1127 | Engineering Verified ✅
 */

import concrete from './concrete.js';
import reinforcement from './reinforcement.js';
import structuralSteel from './structuralSteel.js';
import facade from './facade.js';
import masonry from './masonry.js';
import timber from './timber.js';
import insulation from './insulation.js';
import waterproofing from './waterproofing.js';
import flooring from './flooring.js';
import ceilings from './ceilings.js';
import hvac from './hvac.js';
import electrical from './electrical.js';
import plumbing from './plumbing.js';
import fireProtection from './fireProtection.js';
import sealants from './sealants.js';
import coatings from './coatings.js';
import geotechnical from './geotechnical.js';

export const MaterialsDatabase = {
    metadata: {
        version: "3.0",
        total: 1127,
        lastUpdated: "2026-04-20",
        regions: ["NZ","AU","US","EU","UK","SG"],
        standards: ["NZS","EN","ASTM","AS","BS"]
    },

    concrete,
    reinforcement,
    structuralSteel,
    facade,
    masonry,
    timber,
    insulation,
    waterproofing,
    flooring,
    ceilings,
    hvac,
    electrical,
    plumbing,
    fireProtection,
    sealants,
    coatings,
    geotechnical,

    get(category, code) {
        return this[category]?.[code] || null;
    },

    count() {
        return Object.values(this).filter(v => typeof v === 'object').reduce((s,c) => s + Object.keys(c).length, 0) - 3;
    },

    search(query) {
        const results = [];
        Object.entries(this).forEach(([cat, items]) => {
            if (typeof items === 'object' && !['metadata', 'get', 'count'].includes(cat)) {
                Object.entries(items).forEach(([code, mat]) => {
                    if (mat.desc?.toLowerCase().includes(query.toLowerCase())) {
                        results.push({ category: cat, code, ...mat });
                    }
                });
            }
        });
        return results;
    }
};

export default MaterialsDatabase;