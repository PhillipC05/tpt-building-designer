/**
 * GIS Context Loader
 * Loads real site context data from OpenStreetMap (free, no API key required).
 * Uses Nominatim for geocoding and Overpass API for nearby buildings/features.
 *
 * Data sources:
 *  - Nominatim: https://nominatim.openstreetmap.org (geocoding)
 *  - Overpass API: https://overpass-api.de (OSM feature queries)
 *
 * Usage (browser or server-side fetch):
 *   const gis = new GISContextLoader(building);
 *   const ctx = await gis.loadSiteContext('Sky Tower, Auckland');
 *   const ctx = await gis.loadSiteContextByCoords(-36.8485, 174.7633);
 */

const REQUEST_TIMEOUT_MS = 10_000;

export default class GISContextLoader {
  constructor(buildingModel) {
    this.building = buildingModel;
    this._nominatimBase = 'https://nominatim.openstreetmap.org';
    this._overpassBase = 'https://overpass-api.de/api/interpreter';
    this._lastContext = null;
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  async loadSiteContext(addressOrPlaceName) {
    const coords = await this._geocode(addressOrPlaceName);
    if (!coords) throw new Error(`Could not geocode: "${addressOrPlaceName}"`);
    return this.loadSiteContextByCoords(coords.lat, coords.lng, coords.displayName);
  }

  async loadSiteContextByCoords(lat, lng, displayName = null) {
    const radius = this._siteRadius();

    const [nearbyBuildings, nearbyAmenities, streetInfo] = await Promise.all([
      this._queryNearbyBuildings(lat, lng, radius),
      this._queryNearbyAmenities(lat, lng, radius),
      this._queryStreets(lat, lng, radius * 0.5)
    ]);

    const context = {
      coordinates: { lat, lng },
      displayName: displayName || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      siteRadius: radius,
      nearbyBuildings,
      nearbyAmenities,
      streets: streetInfo,
      summary: this._buildSummary(nearbyBuildings, nearbyAmenities, streetInfo),
      loadedAt: new Date().toISOString()
    };

    this._lastContext = context;
    return context;
  }

  get lastContext() {
    return this._lastContext;
  }

  // ─── Geocoding ────────────────────────────────────────────────────────────

  async _geocode(query) {
    const url = `${this._nominatimBase}/search?q=${encodeURIComponent(query)}&format=json&limit=1&addressdetails=1`;
    const resp = await this._request(url, { headers: { 'Accept-Language': 'en', 'User-Agent': 'TPT-Building-Designer/1.0' } });
    const data = await resp.json();
    if (!data.length) return null;
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), displayName: data[0].display_name };
  }

  async reverseGeocode(lat, lng) {
    const url = `${this._nominatimBase}/reverse?lat=${lat}&lon=${lng}&format=json`;
    const resp = await this._request(url, { headers: { 'User-Agent': 'TPT-Building-Designer/1.0' } });
    return resp.json();
  }

  // ─── Overpass queries ─────────────────────────────────────────────────────

  async _queryNearbyBuildings(lat, lng, radiusM) {
    const query = `
[out:json][timeout:15];
(
  way["building"](around:${radiusM},${lat},${lng});
  relation["building"](around:${radiusM},${lat},${lng});
);
out body;
>;
out skel qt;`;

    const data = await this._overpass(query);
    const buildings = (data.elements || [])
      .filter(e => e.tags?.building)
      .map(e => ({
        id: e.id,
        type: e.tags.building,
        name: e.tags.name || e.tags['addr:housename'] || null,
        levels: parseInt(e.tags['building:levels'] || '0') || null,
        height: parseFloat(e.tags.height || '0') || null,
        use: e.tags.amenity || e.tags.office || e.tags.shop || e.tags.tourism || null
      }))
      .filter(b => b.type !== 'yes' || b.levels || b.height); // filter featureless entries

    return buildings.slice(0, 50); // cap at 50
  }

  async _queryNearbyAmenities(lat, lng, radiusM) {
    const query = `
[out:json][timeout:10];
(
  node["amenity"](around:${radiusM},${lat},${lng});
  node["shop"](around:${radiusM},${lat},${lng});
  node["public_transport"](around:${radiusM},${lat},${lng});
);
out body qt;`;

    const data = await this._overpass(query);
    return (data.elements || [])
      .map(e => ({
        type: e.tags.amenity || e.tags.shop || e.tags.public_transport || 'unknown',
        name: e.tags.name || null,
        lat: e.lat, lng: e.lon
      }))
      .slice(0, 30);
  }

  async _queryStreets(lat, lng, radiusM) {
    const query = `
[out:json][timeout:10];
(
  way["highway"~"primary|secondary|tertiary|residential|pedestrian|footway"](around:${radiusM},${lat},${lng});
);
out body;`;

    const data = await this._overpass(query);
    const streets = (data.elements || [])
      .map(e => ({
        name: e.tags.name || null,
        type: e.tags.highway,
        oneway: e.tags.oneway === 'yes',
        maxspeed: e.tags.maxspeed || null
      }))
      .filter(s => s.name)
      .slice(0, 20);

    return streets;
  }

  async _overpass(query) {
    const resp = await this._request(this._overpassBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(query)
    });
    return resp.json();
  }

  // Fetch from a public map service with a timeout. Failures carry `upstreamStatus`
  // (429 when the service is busy, 502 for other errors, 504 on timeout) so the API can
  // report them instead of a generic 500.
  async _request(url, init = {}) {
    let resp;
    try {
      resp = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (cause) {
      const timedOut = cause?.name === 'TimeoutError';
      const error = new Error(timedOut ? 'Map service did not respond in time' : `Map service unreachable: ${cause.message}`);
      error.upstreamStatus = timedOut ? 504 : 502;
      throw error;
    }
    if (!resp.ok) {
      const busy = resp.status === 429;
      const error = new Error(busy ? 'Map service is busy, try again shortly' : `Map service error: ${resp.status}`);
      error.upstreamStatus = busy ? 429 : 502;
      throw error;
    }
    return resp;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  _siteRadius() {
    // Scale query radius to building footprint: min 200m, max 500m
    const fp = Math.max(
      this.building.parameters.buildingWidth,
      this.building.parameters.buildingDepth
    );
    return Math.min(500, Math.max(200, fp * 3));
  }

  _buildSummary(buildings, amenities, streets) {
    const tallestBuilding = buildings.reduce((max, b) => {
      const h = b.height || (b.levels ? b.levels * 3.5 : 0);
      return h > (max?.estimatedHeight || 0) ? { ...b, estimatedHeight: h } : max;
    }, null);

    const buildingsByType = buildings.reduce((acc, b) => {
      acc[b.type] = (acc[b.type] || 0) + 1;
      return acc;
    }, {});

    const transitStops = amenities.filter(a =>
      ['bus_stop', 'subway_entrance', 'train_station', 'ferry_terminal', 'tram_stop'].includes(a.type)
    ).length;

    const primaryStreets = streets.filter(s => ['primary', 'secondary'].includes(s.type)).map(s => s.name);

    return {
      totalNearbyBuildings: buildings.length,
      buildingsByType,
      tallestNearbyBuilding: tallestBuilding
        ? { name: tallestBuilding.name, estimatedHeight: tallestBuilding.estimatedHeight, levels: tallestBuilding.levels }
        : null,
      transitStopsNearby: transitStops,
      primaryStreetFrontage: [...new Set(primaryStreets)],
      characterDescription: this._describeContext(buildings, amenities, streets)
    };
  }

  _describeContext(buildings, _amenities, _streets) {
    const highRise = buildings.filter(b => (b.levels || 0) > 10).length;
    const commercial = buildings.filter(b => ['office', 'commercial', 'retail'].includes(b.type)).length;
    const residential = buildings.filter(b => ['residential', 'apartments', 'house'].includes(b.type)).length;

    if (highRise > 3) return 'Dense urban CBD with multiple high-rise buildings';
    if (commercial > residential) return 'Commercial/mixed-use urban precinct';
    if (residential > commercial) return 'Predominantly residential neighbourhood';
    return 'Mixed-use urban area';
  }
}
