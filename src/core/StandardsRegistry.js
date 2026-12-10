/**
 * International Building Standards Registry
 * Region specific code compliance for all jurisdictions
 */

import { standardsTable, has as catalogueHas, resolve as resolveRegion } from '../regions/index.js';

export class StandardsRegistry {
    constructor() {
        this.standards = this.loadStandards();
        this.currentRegion = 'NZ';
    }

    /** Regions with standards, loads and hazard defaults, from the region catalogue (src/regions). */
    loadStandards() {
        return standardsTable();
    }

    setRegion(regionCode) {
        if (!this.standards[regionCode]) {
            const available = Object.keys(this.standards).join(', ');
            if (catalogueHas(regionCode)) {
                throw new Error(`No standards data yet for ${resolveRegion(regionCode).name} (${regionCode}). Regions with standards data: ${available}`);
            }
            throw new Error(`Unknown region code: ${regionCode}. Available: ${available}`);
        }
        this.currentRegion = regionCode;
        return this.standards[regionCode];
    }

    getCurrentStandard(type) {
        return this.standards[this.currentRegion].standards[type];
    }

    getRegionalFactor(factor) {
        return this.standards[this.currentRegion][factor];
    }

    /** Factor for a given region, without changing the current region. */
    getRegionalFactorFor(regionCode, factor) {
        const standard = this.standards[regionCode];
        if (!standard) throw new Error(`Unknown region code: ${regionCode}`);
        return standard[factor];
    }

    getComplianceMatrix() {
        return {
            region: this.currentRegion,
            standards: this.standards[this.currentRegion].standards,
            complianceStatus: 'PRELIMINARY',
            checkStatus: this.generateComplianceChecks()
        };
    }

    generateComplianceChecks() {
        const checks = [];
        Object.entries(this.standards[this.currentRegion].standards).forEach(([type, code]) => {
            checks.push({
                type,
                code,
                status: 'REQUIRED',
                checked: false,
                auditor: null
            });
        });
        return checks;
    }

    getAvailableRegions() {
        return Object.entries(this.standards).map(([code, region]) => ({
            code,
            name: region.name
        }));
    }

    isDevelopingMarket() {
        return this.standards[this.currentRegion].developingMarket === true;
    }

    getCostAdjustmentFactor() {
        if (this.isDevelopingMarket()) {
            return 0.65;
        }
        return 1.0;
    }

    getLabourProductivityFactor() {
        if (this.isDevelopingMarket()) {
            return 0.6;
        }
        return 1.0;
    }

    getMaterialAvailabilityFactor() {
        if (this.isDevelopingMarket()) {
            return 0.8;
        }
        return 1.0;
    }

    getSupportedCities() {
        return [
            'Auckland', 'Sydney', 'Melbourne', 'Singapore', 'Hong Kong',
            'Tokyo', 'Shanghai', 'Beijing', 'Mumbai', 'Delhi',
            'London', 'Paris', 'Berlin', 'New York', 'Chicago',
            'Los Angeles', 'Dubai', 'Johannesburg', 'Nairobi', 'Lagos',
            'Jakarta', 'Bangkok', 'Kuala Lumpur', 'Seoul', 'Moscow'
        ];
    }
}

export default new StandardsRegistry();