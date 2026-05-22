/**
 * TPT Building Designer - Parameter Preset Favourites
 * Phase 21: Quick Parameter Management System
 * 
 * Preset storage, categorisation, import/export,
 * quick apply functionality and preset organisation
 */

class ParameterPresetFavourites {
  constructor() {
    this.presets = new Map();
    this.categories = new Set(['Default', 'Structural', 'Architectural', 'MEP', 'Cost']);
    this.subscribers = [];
  }

  /**
   * Save a new parameter preset
   */
  savePreset(name, parameters, options = {}) {
    const preset = {
      id: options.id || `preset_${Date.now()}`,
      name,
      description: options.description || '',
      category: options.category || 'Default',
      tags: options.tags || [],
      parameters: JSON.parse(JSON.stringify(parameters)),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      useCount: 0,
      favourite: options.favourite || false
    };

    this.presets.set(preset.id, preset);
    this.notifySubscribers();
    return preset.id;
  }

  /**
   * Update existing preset
   */
  updatePreset(id, updates) {
    if (!this.presets.has(id)) return false;

    const preset = this.presets.get(id);
    Object.assign(preset, updates);
    preset.updatedAt = Date.now();

    this.notifySubscribers();
    return true;
  }

  /**
   * Delete preset
   */
  deletePreset(id) {
    const result = this.presets.delete(id);
    this.notifySubscribers();
    return result;
  }

  /**
   * Get preset by id
   */
  getPreset(id) {
    if (!this.presets.has(id)) return null;
    
    const preset = this.presets.get(id);
    preset.useCount++;
    
    return JSON.parse(JSON.stringify(preset));
  }

  /**
   * Get all presets with optional filtering
   */
  getPresets(filter = {}) {
    let results = Array.from(this.presets.values());

    if (filter.category) {
      results = results.filter(p => p.category === filter.category);
    }

    if (filter.favourite) {
      results = results.filter(p => p.favourite === true);
    }

    if (filter.tag) {
      results = results.filter(p => p.tags.includes(filter.tag));
    }

    if (filter.search) {
      const search = filter.search.toLowerCase();
      results = results.filter(p => 
        p.name.toLowerCase().includes(search) || 
        p.description.toLowerCase().includes(search)
      );
    }

    if (filter.sortBy === 'name') results.sort((a, b) => a.name.localeCompare(b.name));
    if (filter.sortBy === 'usage') results.sort((a, b) => b.useCount - a.useCount);
    if (filter.sortBy === 'recent') results.sort((a, b) => b.updatedAt - a.updatedAt);

    return results.map(p => JSON.parse(JSON.stringify(p)));
  }

  /**
   * Toggle favourite status
   */
  toggleFavourite(id) {
    if (!this.presets.has(id)) return false;
    
    const preset = this.presets.get(id);
    preset.favourite = !preset.favourite;
    
    this.notifySubscribers();
    return preset.favourite;
  }

  /**
   * Apply preset to building parameters
   */
  applyPreset(id, targetParameters) {
    const preset = this.getPreset(id);
    if (!preset) return null;

    const applied = {
      matched: 0,
      modified: 0,
      changes: []
    };

    Object.entries(preset.parameters).forEach(([key, value]) => {
      if (key in targetParameters) {
        applied.matched++;
        if (JSON.stringify(targetParameters[key]) !== JSON.stringify(value)) {
          applied.changes.push({
            parameter: key,
            oldValue: targetParameters[key],
            newValue: value
          });
          targetParameters[key] = JSON.parse(JSON.stringify(value));
          applied.modified++;
        }
      }
    });

    return applied;
  }

  /**
   * Create a new category
   */
  addCategory(categoryName) {
    this.categories.add(categoryName);
    this.notifySubscribers();
  }

  /**
   * Remove category
   */
  removeCategory(categoryName) {
    if (categoryName === 'Default') return false;
    
    // Move all presets from this category to Default
    this.getPresets({ category: categoryName }).forEach(preset => {
      preset.category = 'Default';
    });

    this.categories.delete(categoryName);
    this.notifySubscribers();
    return true;
  }

  getCategories() {
    return Array.from(this.categories);
  }

  /**
   * Export presets to JSON
   */
  exportPresets(ids = null) {
    const presets = ids 
      ? ids.map(id => this.presets.get(id)).filter(Boolean)
      : Array.from(this.presets.values());

    return JSON.stringify({
      version: 1,
      exportedAt: Date.now(),
      presets: presets.map(p => ({
        name: p.name,
        description: p.description,
        category: p.category,
        tags: p.tags,
        parameters: p.parameters,
        favourite: p.favourite
      }))
    }, null, 2);
  }

  /**
   * Import presets from JSON
   */
  importPresets(jsonData) {
    try {
      const data = JSON.parse(jsonData);
      const imported = [];

      data.presets.forEach(presetData => {
        const id = this.savePreset(presetData.name, presetData.parameters, {
          description: presetData.description,
          category: presetData.category,
          tags: presetData.tags,
          favourite: presetData.favourite
        });
        imported.push(id);
      });

      return {
        success: true,
        count: imported.length,
        ids: imported
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get most commonly used presets
   */
  getMostUsed(limit = 5) {
    return this.getPresets({ sortBy: 'usage' }).slice(0, limit);
  }

  /**
   * Get all favourite presets
   */
  getFavourites() {
    return this.getPresets({ favourite: true });
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notifySubscribers() {
    const status = this.getStatus();
    this.subscribers.forEach(callback => callback(status));
  }

  getStatus() {
    return {
      totalPresets: this.presets.size,
      categories: this.getCategories(),
      favouriteCount: this.getFavourites().length
    };
  }
}

export default ParameterPresetFavourites;