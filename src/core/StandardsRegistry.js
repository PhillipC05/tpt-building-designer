/**
 * International Building Standards Registry
 * Region specific code compliance for all jurisdictions
 */

import { standardsTable, standardsEntry, has as catalogueHas } from '../regions/index.js';

export class StandardsRegistry {
    constructor() {
        this.standards = this.loadStandards();
        this.currentRegion = 'NZ';
    }

    /**
     * Every region's standards, loads and hazard defaults, from the region catalogue (src/regions). A region
     * with no data of its own inherits the generic placeholders; its `basis` is then 'generic'.
     */
    loadStandards() {
        return standardsTable();
    }

    /** Apply the user's edits for a region (see regions/userProfile.js). Pass {} to go back to the defaults. */
    applyOverrides(regionCode, overrides = {}) {
        if (!catalogueHas(regionCode)) throw new Error(`Unknown region code: ${regionCode}`);
        this.standards[regionCode] = standardsEntry(regionCode, overrides);
        return this.standards[regionCode];
    }

    /** 'region' if the current region supplies its own standards, loads and hazard defaults; otherwise 'generic'. */
    getDataBasis() {
        return this.standards[this.currentRegion].basis;
    }

    setRegion(regionCode) {
        if (!this.standards[regionCode]) {
            throw new Error(`Unknown region code: ${regionCode}. Available: ${Object.keys(this.standards).join(', ')}`);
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