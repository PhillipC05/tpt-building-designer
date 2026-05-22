/**
 * ModuleManager - Automatic dependency-ordered cascade system
 * 
 * Replaces manual module attachment and duplicate cascade code with
 * automatic dependency resolution, error isolation, and lazy evaluation.
 *
 * Architecture:
 * - Modules declare dependencies (e.g., "structural" depends on "core")
 * - ModuleManager sorts execution order automatically
 * - Errors in one module don't break others
 * - Only recalculates modules whose inputs changed
 */

export class ModuleManager {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.modules = new Map();
        this.moduleOrder = [];
        this.errors = new Map();
        this.lastModified = null;
    }

    /**
     * Register a module with its dependencies
     * @param {string} name - Module identifier
     * @param {object} instance - Module instance
     * @param {string[]} dependencies - Names of modules this depends on
     * @param {object} options - { method: 'recalculate'|'performAnalysis'|etc }
     */
    register(name, instance, dependencies = [], options = {}) {
        this.modules.set(name, {
            instance,
            dependencies,
            method: options.method || 'recalculate',
            requiresDom: options.requiresDom || false,
            lastUpdated: 0,
            error: null
        });
        this._reorder();
        return this;
    }

    /**
     * Recalculate all modules in dependency order
     */
    recalculateAll(changedParams = []) {
        const now = Date.now();
        this.errors.clear();

        for (const name of this.moduleOrder) {
            const mod = this.modules.get(name);
            if (!mod || !mod.instance) continue;
            if (mod.requiresDom && typeof document === 'undefined') continue;

            try {
                const method = typeof mod.method === 'function' 
                    ? mod.method 
                    : mod.instance[mod.method];
                
                if (typeof method === 'function') {
                    if (changedParams.length > 0 && typeof method === 'function') {
                        method.call(mod.instance, changedParams);
                    } else {
                        method.call(mod.instance);
                    }
                }
                mod.error = null;
                mod.lastUpdated = now;
            } catch (err) {
                mod.error = err;
                this.errors.set(name, err);
                console.warn(`[ModuleManager] ${name} failed:`, err.message);
                // Don't rethrow - isolate errors
            }
        }

        this.lastModified = now;
        return this.errors.size === 0;
    }

    /**
     * Recalculate specific modules and their dependents
     */
    recalculateAffected(moduleNames) {
        const toUpdate = new Set(moduleNames);
        // Add all dependents of changed modules
        for (const [name, mod] of this.modules) {
            if (mod.dependencies.some(d => moduleNames.includes(d))) {
                toUpdate.add(name);
            }
        }
        return this._recalculateSubset([...toUpdate]);
    }

    /**
     * Get all module reports
     */
    getAllReports() {
        const reports = {};
        for (const [name, mod] of this.modules) {
            if (mod.instance && typeof mod.instance.getReport === 'function') {
                try {
                    reports[name] = mod.instance.getReport();
                } catch (err) {
                    reports[name] = { error: err.message };
                }
            }
        }
        return reports;
    }

    /**
     * Get error summary for all modules
     */
    getErrorSummary() {
        const summary = [];
        for (const [name, err] of this.errors) {
            summary.push({ module: name, error: err.message });
        }
        return summary;
    }

    /**
     * Check if any module has errors
     */
    hasErrors() {
        return this.errors.size > 0;
    }

    /**
     * Clean up all modules
     */
    dispose() {
        for (const [, mod] of this.modules) {
            if (mod.instance && typeof mod.instance.dispose === 'function') {
                try {
                    mod.instance.dispose();
                } catch (err) {
                    // Silently handle disposal errors
                }
            }
        }
        this.modules.clear();
        this.moduleOrder = [];
        this.errors.clear();
    }

    /**
     * Topological sort of modules by dependencies
     */
    _reorder() {
        const visited = new Set();
        const order = [];
        const temp = new Set();

        const visit = (name) => {
            if (temp.has(name)) {
                console.warn(`[ModuleManager] Circular dependency detected: ${name}`);
                return;
            }
            if (visited.has(name)) return;
            temp.add(name);

            const mod = this.modules.get(name);
            if (mod) {
                for (const dep of mod.dependencies) {
                    if (this.modules.has(dep)) {
                        visit(dep);
                    }
                }
            }

            temp.delete(name);
            visited.add(name);
            order.push(name);
        };

        for (const name of this.modules.keys()) {
            if (!visited.has(name)) visit(name);
        }

        this.moduleOrder = order;
    }

    /**
     * Recalculate a specific subset of modules
     */
    _recalculateSubset(names) {
        const now = Date.now();
        let success = true;

        for (const name of this.moduleOrder) {
            if (!names.includes(name)) continue;
            const mod = this.modules.get(name);
            if (!mod || !mod.instance) continue;

            try {
                const method = typeof mod.method === 'function'
                    ? mod.method
                    : mod.instance[mod.method];
                if (typeof method === 'function') {
                    method.call(mod.instance);
                }
                mod.error = null;
                mod.lastUpdated = now;
            } catch (err) {
                mod.error = err;
                this.errors.set(name, err);
                success = false;
            }
        }

        this.lastModified = now;
        return success;
    }
}