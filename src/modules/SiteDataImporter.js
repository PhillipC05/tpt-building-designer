/**
 * Site-specific planning and hazard data.
 *
 * Data comes from two places, and a value from a site file always wins:
 *
 *  1. A user-supplied GeoJSON file (nothing is fetched over the network). A FeatureCollection of
 *     Polygon features, coordinates in [longitude, latitude] order, with one of three kinds:
 *
 *       height_limit  properties.maxHeightM              highest permitted building height (m)
 *       parcel        properties.frontSetbackM,          minimum distances from the boundary (m);
 *                     properties.sideSetbackM,           the parcel is treated as a rectangle
 *                     properties.rearSetbackM            spanning its bounding box
 *       hazard        properties.seismicZoneFactor       site hazard factors (NZS 1170.5 Z and/or
 *                     properties.windLoadFactor          a wind regional factor)
 *
 *     Only outer rings are used. Where several features of one kind contain a location, the most
 *     restrictive value wins (lowest height limit, largest setbacks, highest hazard factors).
 *
 *  2. Built-in assumptions (DEFAULT_ASSUMPTIONS, editable with setAssumptions). These are NOT
 *     district-plan values. They apply wherever the site file has no value, and every result says
 *     which values were assumed.
 */

const KINDS = ['height_limit', 'parcel', 'hazard'];
const FACTOR_LIMITS = { seismicZoneFactor: [0, 1], windLoadFactor: [0, 3] };
const SETBACK_KEYS = ['front', 'side', 'rear'];
const METRES_PER_DEG_LAT = 110540;
const METRES_PER_DEG_LNG_AT_EQUATOR = 111320;

/** Starting values for a site with no file. Setbacks match CodeComplianceChecker's defaults. */
export const DEFAULT_ASSUMPTIONS = Object.freeze({
  heightLimitM: null,
  setbacks: Object.freeze({ front: 8, side: 5, rear: 6 }),
  parcelWidthM: null,
  parcelDepthM: null,
});

export class SiteDataError extends Error {}

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isNullOrPositive = (v) => v === null || (isFiniteNumber(v) && v > 0);

/** Outer rings of a Polygon or MultiPolygon feature, one ring per polygon. */
function ringsOf(feature, index) {
  const g = feature.geometry;
  let polygons;
  if (g && g.type === 'Polygon') polygons = [g.coordinates];
  else if (g && g.type === 'MultiPolygon') polygons = g.coordinates;
  else throw new SiteDataError(`feature ${index}: geometry must be a Polygon or MultiPolygon`);
  if (!Array.isArray(polygons) || polygons.length === 0) {
    throw new SiteDataError(`feature ${index}: geometry has no polygons`);
  }
  return polygons.map(poly => {
    if (!Array.isArray(poly) || !Array.isArray(poly[0])) throw new SiteDataError(`feature ${index}: malformed polygon`);
    const ring = poly[0];
    if (ring.length < 4) throw new SiteDataError(`feature ${index}: polygon needs at least 3 corners`);
    for (const pt of ring) {
      if (!Array.isArray(pt) || !isFiniteNumber(pt[0]) || !isFiniteNumber(pt[1])) {
        throw new SiteDataError(`feature ${index}: coordinates must be [longitude, latitude] numbers`);
      }
    }
    return ring;
  });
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

/** Bounding box of a ring in metres. */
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
    this.assumptions = {
      heightLimitM: DEFAULT_ASSUMPTIONS.heightLimitM,
      setbacks: { ...DEFAULT_ASSUMPTIONS.setbacks },
      parcelWidthM: DEFAULT_ASSUMPTIONS.parcelWidthM,
      parcelDepthM: DEFAULT_ASSUMPTIONS.parcelDepthM,
    };
  }

  /**
   * Replace the assumptions. Pass only the fields to change. null means "no value" for the
   * height limit and parcel size. Throws SiteDataError and changes nothing if a value is invalid.
   */
  setAssumptions(next = {}) {
    const a = { ...this.assumptions, ...next, setbacks: { ...this.assumptions.setbacks, ...(next.setbacks || {}) } };
    if (!isNullOrPositive(a.heightLimitM)) throw new SiteDataError('height limit must be empty or a positive number');
    if (!isNullOrPositive(a.parcelWidthM)) throw new SiteDataError('parcel width must be empty or a positive number');
    if (!isNullOrPositive(a.parcelDepthM)) throw new SiteDataError('parcel depth must be empty or a positive number');
    for (const key of SETBACK_KEYS) {
      if (!isFiniteNumber(a.setbacks[key]) || a.setbacks[key] < 0) {
        throw new SiteDataError(`${key} setback must be zero or a positive number`);
      }
    }
    this.assumptions = {
      heightLimitM: a.heightLimitM,
      setbacks: { front: a.setbacks.front, side: a.setbacks.side, rear: a.setbacks.rear },
      parcelWidthM: a.parcelWidthM,
      parcelDepthM: a.parcelDepthM,
    };
    return { ...this.assumptions, setbacks: { ...this.assumptions.setbacks } };
  }

  /**
   * Replace the site file data. Accepts a parsed object or a JSON string.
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
      const rings = ringsOf(feature, index);
      if (!KINDS.includes(props.kind)) {
        throw new SiteDataError(`feature ${index}: kind must be one of ${KINDS.join(', ')}`);
      }
      const out = { kind: props.kind, rings, label: props.label ?? null };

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
    return this.features.filter(f => f.kind === kind && f.rings.some(r => pointInRing(lng, lat, r)));
  }

  /**
   * Everything known about a location. Each value comes from the site file when it covers the
   * location, otherwise from the assumptions. `sources` says which: 'file', 'assumed' or null.
   */
  lookup(lat, lng) {
    const heights = this._containing('height_limit', lat, lng).map(f => f.maxHeightM);
    const parcels = this._containing('parcel', lat, lng);
    const hazards = this._containing('hazard', lat, lng);

    const factors = {};
    for (const key of Object.keys(FACTOR_LIMITS)) {
      const values = hazards.map(h => h.factors[key]).filter(v => v !== undefined);
      factors[key] = values.length ? Math.max(...values) : null;
    }

    // Height limit
    let heightLimitM = null;
    let heightSource = null;
    if (heights.length) {
      heightLimitM = Math.min(...heights);
      heightSource = 'file';
    } else if (this.assumptions.heightLimitM !== null) {
      heightLimitM = this.assumptions.heightLimitM;
      heightSource = 'assumed';
    }

    // Setbacks and parcel size
    let setbacks;
    let setbacksSource;
    let parcelSize = null;
    let parcelSource = null;
    if (parcels.length) {
      setbacks = {
        front: Math.max(...parcels.map(x => x.setbacks.front)),
        side: Math.max(...parcels.map(x => x.setbacks.side)),
        rear: Math.max(...parcels.map(x => x.setbacks.rear)),
      };
      setbacksSource = 'file';
      parcelSize = ringSizeMetres(parcels[0].rings.flat());
      parcelSource = 'file';
    } else {
      setbacks = { ...this.assumptions.setbacks };
      setbacksSource = 'assumed';
      if (this.assumptions.parcelWidthM !== null && this.assumptions.parcelDepthM !== null) {
        parcelSize = { width: this.assumptions.parcelWidthM, depth: this.assumptions.parcelDepthM };
        parcelSource = 'assumed';
      }
    }

    return {
      coordinates: { lat, lng },
      heightLimitM,
      setbacks,
      parcelSize,
      seismicZoneFactor: factors.seismicZoneFactor,
      windLoadFactor: factors.windLoadFactor,
      sources: { heightLimit: heightSource, setbacks: setbacksSource, parcelSize: parcelSource },
    };
  }

  /**
   * Factors the structural engine should use at the current site.
   * Returns only the factors the site file provides; the rest fall back to regional defaults.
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
   * Compare the current building with the site data. The footprint is assumed centred on a
   * rectangular parcel (its bounding box is used).
   * Returns { status: 'compliant' | 'breach', issues, notes, assumed, lookup }.
   *  - issues: limits that the building breaches
   *  - notes: checks that could not run (for example, parcel size unknown)
   *  - assumed: which values came from the built-in assumptions, not the site file
   */
  checkMassing() {
    if (!this.site) throw new SiteDataError('set a site location first');
    const found = this.lookup(this.site.lat, this.site.lng);
    const issues = [];
    const notes = [];
    const assumed = [];
    const from = found.sources;

    if (from.heightLimit === 'assumed') assumed.push('height limit');
    if (from.setbacks === 'assumed') assumed.push('setbacks');
    if (from.parcelSize === 'assumed') assumed.push('parcel size');

    const height = this.building.totalHeight;
    if (found.heightLimitM !== null && height > found.heightLimitM) {
      const suffix = from.heightLimit === 'assumed' ? ' (assumed limit)' : '';
      issues.push(`Height ${height.toFixed(1)} m exceeds the ${found.heightLimitM} m limit by ${(height - found.heightLimitM).toFixed(1)} m${suffix}`);
    }

    if (found.heightLimitM === null) {
      notes.push('No height limit in the site data. The zone height applies and is not in the data, so the height check is not run.');
    }

    if (found.parcelSize) {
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
    } else {
      notes.push('Setback check not run: parcel size is unknown. Enter the parcel width and depth, or load a site file.');
    }

    return { status: issues.length ? 'breach' : 'compliant', issues, notes, assumed, lookup: found };
  }
}
