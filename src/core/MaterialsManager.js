/**
 * TPT Building Designer - Materials Manager
 * 
 * Full CRUD operations, pricing maintenance, regional adjustment,
 * version control, and bulk update system for materials database.
 */

import MaterialsDatabase from './materials/index.js';

export class MaterialsManager {
    constructor() {
        this.db = MaterialsDatabase;
        this.currentRegion = 'NZ';
        this.priceMultipliers = this.getRegionalMultipliers();
        this.modificationLog = [];
        this.version = 1;
    }

    /**
     * CREATE - Add new material to database
     */
    createMaterial(category, code, materialData) {
        if (!this.db[category]) {
            this.db[category] = {};
        }

        const material = {
            id: `${category.slice(0,4).toUpperCase()}-${String(Object.keys(this.db[category]).length + 1).padStart(4, '0')}`,
            ...materialData,
            createdAt: new Date(),
            modifiedAt: new Date(),
            custom: true
        };

        this.db[category][code] = material;
        
        this.logAction('CREATE', category, code, material);
        return material;
    }

    /**
     * READ - Get material from database
     */
    getMaterial(category, code, applyRegionalPricing = true) {
        const material = this.db[category]?.[code];
        if (!material) return null;

        if (applyRegionalPricing && this.priceMultipliers[this.currentRegion]) {
            return {
                ...material,
                cost: material.cost * this.priceMultipliers[this.currentRegion]
            };
        }

        return material;
    }

    /**
     * UPDATE - Update existing material
     */
    updateMaterial(category, code, updates) {
        const material = this.db[category]?.[code];
        if (!material) return false;

        this.db[category][code] = {
            ...material,
            ...updates,
            modifiedAt: new Date()
        };

        this.logAction('UPDATE', category, code, updates);
        return this.db[category][code];
    }

    /**
     * DELETE - Remove material from database
     */
    deleteMaterial(category, code) {
        if (!this.db[category]?.[code]) return false;
        
        const deleted = this.db[category][code];
        delete this.db[category][code];
        
        this.logAction('DELETE', category, code, deleted);
        return true;
    }

    /**
     * Bulk price update by percentage
     */
    bulkPriceUpdate(category, percentage) {
        const multiplier = 1 + (percentage / 100);
        let count = 0;

        if (this.db[category]) {
            Object.keys(this.db[category]).forEach(code => {
                this.db[category][code].cost *= multiplier;
                this.db[category][code].modifiedAt = new Date();
                count++;
            });
        } else if (category === 'ALL') {
            Object.keys(this.db).forEach(cat => {
                if (typeof this.db[cat] === 'object' && this.db[cat].materials) {
                    Object.keys(this.db[cat].materials || this.db[cat]).forEach(code => {
                        if (this.db[cat].materials?.[code]) {
                            this.db[cat].materials[code].cost *= multiplier;
                            this.db[cat].materials[code].modifiedAt = new Date();
                        } else if (this.db[cat][code]?.cost) {
                            this.db[cat][code].cost *= multiplier;
                            this.db[cat][code].modifiedAt = new Date();
                        }
                        count++;
                    });
                }
            });
        }

        this.logAction('BULK_PRICE', category, `${percentage}%`, { updated: count });
        return count;
    }

    /**
     * Carbon footprint bulk update
     */
    bulkCarbonUpdate(category, percentage) {
        const multiplier = 1 + (percentage / 100);
        let count = 0;

        if (this.db[category]) {
            Object.keys(this.db[category]).forEach(code => {
                this.db[category][code].co2 *= multiplier;
                this.db[category][code].modifiedAt = new Date();
                count++;
            });
        }

        this.logAction('BULK_CARBON', category, `${percentage}%`, { updated: count });
        return count;
    }

    /**
     * Set active region for pricing
     */
    setRegion(regionCode) {
        if (this.priceMultipliers[regionCode]) {
            this.currentRegion = regionCode;
            return true;
        }
        return false;
    }

    /**
     * Get regional price multipliers
     */
    getRegionalMultipliers() {
        return {
            'NZ': 1.00,
            'AU': 1.08,
            'UK': 1.22,
            'US': 1.15,
            'EU': 1.18,
            'SG': 1.35
        };
    }

    /**
     * Search materials database
     */
    searchMaterials(query, category = null) {
        const results = [];
        const categories = category ? [category] : Object.keys(this.db).filter(k => typeof this.db[k] === 'object');

        categories.forEach(cat => {
            const items = this.db[cat].materials || this.db[cat];
            Object.entries(items).forEach(([code, mat]) => {
                if (mat.description && mat.description.toLowerCase().includes(query.toLowerCase())) {
                    results.push({ category: cat, code, ...mat });
                }
            });
        });

        return results;
    }

    /**
     * Export database to JSON
     */
    exportDatabase() {
        return {
            metadata: this.db.metadata,
            exportDate: new Date(),
            region: this.currentRegion,
            materials: this.db
        };
    }

    /**
     * Import database from JSON
     */
    importDatabase(data) {
        this.db = data.materials;
        this.version++;
        this.logAction('IMPORT', 'DATABASE', '', { version: this.version });
        return true;
    }

    /**
     * Get modification history
     */
    getHistory(limit = 50) {
        return this.modificationLog.slice(-limit).reverse();
    }

    /**
     * User Pricing Interface Methods
     */

    /**
     * Update single material price with audit log
     * For user interface use
     */
    updatePrice(category, code, newPrice, user = 'system', notes = '') {
        const material = this.getMaterial(category, code, false);
        if (!material) return false;

        const oldPrice = material.cost;
        const changePercent = ((newPrice - oldPrice) / oldPrice * 100).toFixed(2);

        this.updateMaterial(category, code, { cost: newPrice });
        
        this.logAction('PRICE_UPDATE', category, code, {
            oldPrice,
            newPrice,
            changePercent: `${changePercent}%`,
            user,
            notes
        });

        return true;
    }

    /**
     * Apply percentage price adjustment to entire category
     * For bulk price updates
     */
    adjustCategoryPrices(category, percentChange, user = 'system', notes = '') {
        const count = this.bulkPriceUpdate(category, percentChange);
        
        this.logAction('CATEGORY_PRICE_ADJUST', category, '', {
            percentChange: `${percentChange}%`,
            itemsUpdated: count,
            user,
            notes
        });

        return count;
    }

    /**
     * Apply global price adjustment across all materials
     * For CPI / market wide price changes
     */
    adjustGlobalPrices(percentChange, user = 'system', notes = '') {
        const count = this.bulkPriceUpdate('ALL', percentChange);
        
        this.logAction('GLOBAL_PRICE_ADJUST', 'ALL', '', {
            percentChange: `${percentChange}%`,
            itemsUpdated: count,
            user,
            notes
        });

        return count;
    }

    /**
     * Get price history for a material
     */
    getPriceHistory(category, code) {
        return this.modificationLog
            .filter(log => log.category === category && log.code === code && log.action === 'PRICE_UPDATE')
            .reverse();
    }

    /**
     * Export price list for spreadsheet editing
     */
    exportPriceList(category = null) {
        const prices = [];
        const categories = category ? [category] : Object.keys(this.db).filter(k => typeof this.db[k] === 'object' && !['metadata', 'get', 'count'].includes(k));

        categories.forEach(cat => {
            Object.entries(this.db[cat]).forEach(([code, mat]) => {
                if (mat.cost) {
                    prices.push({
                        category: cat,
                        code,
                        description: mat.desc || mat.description,
                        unit: mat.unit,
                        currentPrice: mat.cost,
                        lastUpdated: mat.modifiedAt || mat.createdAt || new Date()
                    });
                }
            });
        });

        return prices;
    }

    /**
     * Import price list from spreadsheet
     */
    importPriceList(priceData, user = 'system') {
        let updated = 0;
        priceData.forEach(row => {
            if (row.category && row.code && row.currentPrice) {
                if (this.updatePrice(row.category, row.code, row.currentPrice, user, 'Bulk import')) {
                    updated++;
                }
            }
        });
        return updated;
    }

    /**
     * Log all database actions
     */
    logAction(action, category, code, data) {
        this.modificationLog.push({
            timestamp: new Date(),
            action,
            category,
            code,
            data,
            version: this.version
        });
    }

    /**
     * Get database statistics
     */
    getStats() {
        let totalMaterials = 0;
        const categoryCounts = {};

        Object.entries(this.db).forEach(([key, value]) => {
            if (typeof value === 'object' && !['metadata', 'get', 'count'].includes(key)) {
                const count = Object.keys(value.materials || value).length;
                categoryCounts[key] = count;
                totalMaterials += count;
            }
        });

        return {
            totalMaterials,
            categories: categoryCounts,
            currentRegion: this.currentRegion,
            version: this.version,
            modifications: this.modificationLog.length
        };
    }
}

// Create global singleton instance
export default new MaterialsManager();