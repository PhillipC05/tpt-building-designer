/**
 * Site-specific planning and hazard data, supplied by the user as a GeoJSON file.
 *
 * Nothing is fetched over the network. The file is a FeatureCollection of Polygon
 * features (coordinates in [longitude, latitude] order) with one of three kinds:
 *
 *   height_limit  properties.maxHeightM              highest permitted building height (m)
 *   parcel        properties.frontSetbackM,          minimum distances from the boundary (m);
 *                 properties.sideSetbackM,           the parcel is treated as a rectangle
 *                 properties.rearSetbackM            spanning its bounding box
 *   hazard        properties.seismicZoneFactor       site hazard factors (NZS 1170.5 Z, wind
 *                 and/or properties.windLoadFactor   regional factor); either may be given
 *
 * Only outer rings are used. A location is "inside" a polygon when it falls within its outer ring.
 * Where several features of one kind contain a location, the most restrictive value wins
 * (lowest height limit, largest setbacks, highest hazard factors).
 */

const KINDS = ['height_limit', 'parcel', 'hazard'];
const FACTOR_LIMITS = { seismicZoneFactor: [0, 1], windLoadFactor: [0, 3] };
const METRES_PER_DEG_LAT = 110540;
const METRES_PER_DEG_LNG_AT_EQUATOR = 111320;

export class SiteDataError extends Error {}

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

function ringOf(feature, index) {
  const g = feature.geometry;
  if (!g || g.type !== 'Polygon' || !Array.isArray(g.coordinates) || !Array.isArray(g.coordinates[0])) {
    throw new SiteDataError(`feature ${index}: geometry must be a Polygon`);
  }
  const ring = g.coordinates[0];
  if (ring.length < 4) throw new SiteDataError(`feature ${index}: polygon needs at least 3 corners`);
  for (const pt of ring) {
    if (!Array.isArray(pt) || !isFiniteNumber(pt[0]) || !isFiniteNumber(pt[1])) {
      throw new SiteDataError(`feature ${index}: coordinates must be [longitude, latitude] numbers`);
    }
  }
  return ring;
}

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Bounding box of a ring in metres relative to its south-west corner. */
function ringSizeMetres(ring) {
  const lngs = ring.map(p => p[0]);
  const lats = ring.map(p => p[1]);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const mPerDegLng = METRES_PER_DEG_LNG_AT_EQUATOR * Math.cos((midLat * Math.PI) / 180);
  return {
    width: (Math.max(...lngs) - Math.min(...lngs)) * mPerDegLng,
    depth: (Math.max(...lats) - Math.min(...lats)) * METRES_PER_DEG_LAT,
  };
}

export default class SiteDataImporter {
  constructor(building) {
    this.building = building;
    this.features = [];
    this.source = null;
    this.site = null;
  }

  /**
   * Replace the loaded data. Accepts a parsed object or a JSON string.
   * Throws SiteDataError naming the first invalid feature; nothing is loaded if any feature is invalid.
   */
  load(input, sourceName = 'site data') {
    let json = input;
    if (typeof input === 'string') {
      try { json = JSON.parse(input); } catch { throw new SiteDataError('file is not valid JSON'); }
    }
    if (!json || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) {
      throw new SiteDataError('expected a GeoJSON FeatureCollection');
    }

    const features = json.features.map((feature, index) => {
      const props = feature.properties || {};
      const ring = ringOf(feature, index);
      if (!KINDS.includes(props.kind)) {
        throw new SiteDataError(`feature ${index}: kind must be one of ${KINDS.join(', ')}`);
      }
      const out = { kind: props.kind, ring, label: props.label ?? null };

      if (props.kind === 'height_limit') {
        if (!isFiniteNumber(props.maxHeightM) || props.maxHeightM <= 0) {
          throw new SiteDataError(`feature ${index}: maxHeightM must be a positive number`);
        }
        out.maxHeightM = props.maxHeightM;
      } else if (props.kind === 'parcel') {
        for (const key of ['frontSetbackM', 'sideSetbackM', 'rearSetbackM']) {
          if (!isFiniteNumber(props[key]) || props[key] < 0) {
            throw new SiteDataError(`feature ${index}: ${key} must be zero or a positive number`);
          }
        }
        out.setbacks = { front: props.frontSetbackM, side: props.sideSetbackM, rear: props.rearSetbackM };
      } else {
        const factors = {};
        for (const [key, [min, max]] of Object.entries(FACTOR_LIMITS)) {
          if (props[key] === undefined) continue;
          if (!isFiniteNumber(props[key]) || props[key] <= min || props[key] > max) {
            throw new SiteDataError(`feature ${index}: ${key} must be a number above ${min} and up to ${max}`);
          }
          factors[key] = props[key];
        }
        if (Object.keys(factors).length === 0) {
          throw new SiteDataError(`feature ${index}: hazard features need seismicZoneFactor and/or windLoadFactor`);
        }
        out.factors = factors;
      }
      return out;
    });

    this.features = features;
    this.source = sourceName;
    return this.summary();
  }

  summary() {
    const count = (kind) => this.features.filter(f => f.kind === kind).length;
    return {
      source: this.source,
      heightLimits: count('height_limit'),
      parcels: count('parcel'),
      hazardZones: count('hazard'),
    };
  }

  /** Set the site location used by the checks and by the structural engine. */
  setSite(lat, lng) {
    if (!isFiniteNumber(lat) || !isFiniteNumber(lng)) throw new SiteDataError('site needs numeric lat and lng');
    this.site = { lat, lng };
    return this.lookup(lat, lng);
  }

  /** Features of one kind whose outer ring contains the point. */
  _containing(kind, lat, lng) {
    return this.features.filter(f => f.kind === kind && pointInRing(lng, lat, f.ring));
  }

  /** Everything the data says about a location. Missing values are null. */
  lookup(lat, lng) {
    const heights = this._containing('height_limit', lat, lng).map(f => f.maxHeightM);
    const parcels = this._containing('parcel', lat, lng);
    const hazards = this._containing('hazard', lat, lng);

    const factors = {};
    for (const key of Object.keys(FACTOR_LIMITS)) {
      const values = hazards.map(h => h.factors[key]).filter(v => v !== undefined);
      factors[key] = values.length ? Math.max(...values) : null;
    }

    let setbacks = null;
    let parcelSize = null;
    if (parcels.length) {
      const p = parcels[0];
      setbacks = {
        front: Math.max(...parcels.map(x => x.setbacks.front)),
        side: Math.max(...parcels.map(x => x.setbacks.side)),
        rear: Math.max(...parcels.map(x => x.setbacks.rear)),
      };
      parcelSize = ringSizeMetres(p.ring);
    }

    return {
      coordinates: { lat, lng },
      heightLimitM: heights.length ? Math.min(...heights) : null,
      setbacks,
      parcelSize,
      seismicZoneFactor: factors.seismicZoneFactor,
      windLoadFactor: factors.windLoadFactor,
    };
  }

  /**
   * Factors the structural engine should use at the current site.
   * Returns only the factors the data provides; the rest fall back to regional defaults.
   */
  currentFactors() {
    if (!this.site) return {};
    const found = this.lookup(this.site.lat, this.site.lng);
    const out = {};
    if (found.seismicZoneFactor !== null) out.seismicZoneFactor = found.seismicZoneFactor;
    if (found.windLoadFactor !== null) out.windLoadFactor = found.windLoadFactor;
    return out;
  }

  /**
   * Compare the current building with the site data. Assumes the footprint is centred on the parcel
   * and the parcel is rectangular (its bounding box is used).
   * Returns { status: 'compliant' | 'breach' | 'no_data', issues: [...], lookup }.
   */
  checkMassing() {
    if (!this.site) throw new SiteDataError('set a site location first');
    const found = this.lookup(this.site.lat, this.site.lng);
    const issues = [];
    const hasAnyData = found.heightLimitM !== null || found.setbacks !== null;
    if (!hasAnyData) {
      return { status: 'no_data', issues: ['No height limit or parcel covers this location'], lookup: found };
    }

    const height = this.building.totalHeight;
    if (found.heightLimitM !== null && height > found.heightLimitM) {
      issues.push(`Height ${height.toFixed(1)} m exceeds the ${found.heightLimitM} m limit by ${(height - found.heightLimitM).toFixed(1)} m`);
    }

    if (found.setbacks && found.parcelSize) {
      const { width: pw, depth: pd } = found.parcelSize;
      const bw = this.building.parameters.buildingWidth;
      const bd = this.building.parameters.buildingDepth;
      const availW = pw - 2 * found.setbacks.side;
      const availD = pd - found.setbacks.front - found.setbacks.rear;
      if (bw > availW) {
        issues.push(`Width ${bw} m exceeds the ${availW.toFixed(1)} m available after side setbacks of ${found.setbacks.side} m`);
      }
      if (bd > availD) {
        issues.push(`Depth ${bd} m exceeds the ${availD.toFixed(1)} m available after front and rear setbacks`);
      }
    }

    return { status: issues.length ? 'breach' : 'compliant', issues, lookup: found };
  }
}
