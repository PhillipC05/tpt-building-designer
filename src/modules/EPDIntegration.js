/**
 * EPD Integration (stub)
 * Connects to Environmental Product Declaration databases (Environdec, AUSePD)
 * to replace generic embodied carbon emission factors with real product data.
 *
 * Configure with: EPDIntegration.setApiKey('environdec', '<your-key>')
 * Full implementation requires an Environdec or AUSePD API subscription.
 */

export default class EPDIntegration {
  constructor() {
    this._apiKeys = {};
    this._cache = new Map();
  }

  setApiKey(provider, key) {
    this._apiKeys[provider] = key;
  }

  get isConfigured() {
    return Object.values(this._apiKeys).some(k => k);
  }

  /**
   * Look up an EPD for a product.
   * Returns null when no API key is configured (graceful fallback to generic factors).
   * @param {string} productName - material/product name
   * @param {string} region - ISO country code
   * @returns {Promise<{kgCO2ePerUnit: number, unit: string, source: string}|null>}
   */
  async lookupMaterial(productName, region = 'NZ') {
    if (!this.isConfigured) {
      console.warn('EPDIntegration: no API key configured — returning null (using generic emission factors)');
      return null;
    }

    const cacheKey = `${productName}:${region}`;
    if (this._cache.has(cacheKey)) return this._cache.get(cacheKey);

    // TODO: implement Environdec API call
    // GET https://api.environdec.com/api/v1/EPDLibrary/GetEpdSummaryList?search={productName}
    console.warn('EPDIntegration: API call not yet implemented');
    return null;
  }

  /**
   * Enrich a materials list with real EPD data where available.
   * Items with no EPD match keep their existing emission factors.
   */
  async enrichMaterials(materials) {
    const results = await Promise.all(materials.map(async m => {
      const epd = await this.lookupMaterial(m.material || m.description);
      if (!epd) return m;
      return { ...m, kgCO2ePerUnit: epd.kgCO2ePerUnit, epdSource: epd.source };
    }));
    return results;
  }
}
