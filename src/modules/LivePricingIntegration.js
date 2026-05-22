/**
 * Live Pricing Integration (stub)
 * Connects to construction cost databases (Rawlinsons NZ, Cordell AU)
 * to replace static unit rates with current market pricing.
 *
 * Configure with: LivePricingIntegration.setApiKey('rawlinsons', '<your-key>')
 * Full implementation requires a Rawlinsons or Cordell API subscription.
 */

export default class LivePricingIntegration {
  constructor() {
    this._apiKeys = {};
    this._cache = new Map();
    this._cacheAgeMs = 24 * 60 * 60 * 1000; // 24hr cache
  }

  setApiKey(provider, key) {
    this._apiKeys[provider] = key;
  }

  get isConfigured() {
    return Object.values(this._apiKeys).some(k => k);
  }

  /**
   * Get current market rates for a trade in a region.
   * Returns null when no API key is configured (graceful fallback to static rates).
   * @param {string} region - ISO country code ('NZ', 'AU', 'US', etc.)
   * @param {string} trade - trade code (STRUCTURAL, FACADE, MECHANICAL, etc.)
   * @returns {Promise<{rates: Object, source: string, date: string}|null>}
   */
  async getRates(region, trade) {
    if (!this.isConfigured) {
      console.warn('LivePricingIntegration: no API key configured — using static rates');
      return null;
    }

    const cacheKey = `${region}:${trade}`;
    const cached = this._cache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < this._cacheAgeMs) return cached.data;

    // TODO: implement Rawlinsons/Cordell API call
    console.warn('LivePricingIntegration: API call not yet implemented');
    return null;
  }

  /**
   * Apply live rates to a BOQ, falling back to existing rates where unavailable.
   */
  async enrichBOQ(boqLineItems, region, trade) {
    const liveRates = await this.getRates(region, trade);
    if (!liveRates) return boqLineItems;

    return boqLineItems.map(item => {
      const liveRate = liveRates.rates?.[item.code || item.item];
      return liveRate ? { ...item, unitCost: liveRate, source: 'live' } : item;
    });
  }
}
