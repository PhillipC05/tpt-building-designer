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

/** Metric coordinates (east, north in metres) of rings, relative to an origin in lng/lat. */
function metricRings(rings, origin) {
  const mPerDegLng = METRES_PER_DEG_LNG_AT_EQUATOR * Math.cos((origin.lat * Math.PI) / 180);
  return rings.map(ring => ring.map(([lng, lat]) => [(lng - origin.lng) * mPerDegLng, (lat - origin.lat) * METRES_PER_DEG_LAT]));
}

/** Area centroid of a ring of [x, y] points (closed ring). Falls back to the vertex average for degenerate rings. */
function areaCentroid(ring) {
  let twiceArea = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const c = x0 * y1 - x1 * y0;
    twiceArea += c;
    cx += (x0 + x1) * c;
    cy += (y0 + y1) * c;
  }
  if (Math.abs(twiceArea) < 1e-9) {
    const n = ring.length - 1;
    return { x: ring.slice(0, n).reduce((s, p) => s + p[0], 0) / n, y: ring.slice(0, n).reduce((s, p) => s + p[1], 0) / n };
  }
  return { x: cx / (3 * twiceArea), y: cy / (3 * twiceArea) };
}

/** Signed area of a closed ring of [x, y] points, in square metres. */
function ringArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length - 1; i++) s += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return s / 2;
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Does a centred footprint (half-width, half-depth in metres) fit inside the parcel rings with the
 * required clearance? The footprint perimeter is sampled every SAMPLE_STEP_M metres. It must lie inside
 * the parcel, stay at least 'required' metres from every boundary, and no boundary vertex may fall
 * inside it (which would mean a notch or an intrusion).
 */
const SAMPLE_STEP_M = 0.5;
export function footprintFit(rings, halfW, halfD, required) {
  const edges = [];
  for (const ring of rings) for (let i = 0; i < ring.length - 1; i++) edges.push([ring[i], ring[i + 1]]);
  const corners = [[-halfW, -halfD], [halfW, -halfD], [halfW, halfD], [-halfW, halfD]];
  const perimeter = [];
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = corners[k];
    const [bx, by] = corners[(k + 1) % 4];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / SAMPLE_STEP_M));
    for (let j = 0; j < n; j++) perimeter.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }

  let clearance = Infinity;
  for (const [x, y] of perimeter) {
    if (!rings.some(r => pointInRing(x, y, r))) {
      return { fits: false, outside: true, clearance: 0, required };
    }
    for (const [a, b] of edges) clearance = Math.min(clearance, distanceToSegment(x, y, a[0], a[1], b[0], b[1]));
  }
  for (const ring of rings) {
    for (const [x, y] of ring) {
      if (Math.abs(x) < halfW && Math.abs(y) < halfD) return { fits: false, outside: false, clearance: 0, required };
    }
  }
  return { fits: clearance >= required, outside: false, clearance, required };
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
      parcelRings: parcels.length ? parcels[0].rings : null,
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

    if (this.features.some(f => f.kind === 'parcel') && !found.parcelRings) {
      notes.push('No parcel in the site file covers this location, so the setbacks are the assumed values.');
    }

    if (found.heightLimitM === null) {
      notes.push('No height limit in the site data. The zone height applies and is not in the data, so the height check is not run.');
    }

    if (found.parcelRings) {
      const bw = this.building.parameters.buildingWidth;
      const bd = this.building.parameters.buildingDepth;
      const required = Math.max(found.setbacks.front, found.setbacks.side, found.setbacks.rear);
      const origin = { lng: 0, lat: 0 };
      const all = found.parcelRings.flat();
      origin.lng = all.reduce((s, p) => s + p[0], 0) / all.length;
      origin.lat = all.reduce((s, p) => s + p[1], 0) / all.length;
      const rings = metricRings(found.parcelRings, origin);
      const largest = rings.reduce((best, r) => (Math.abs(ringArea(r)) > Math.abs(ringArea(best)) ? r : best), rings[0]);
      const c = areaCentroid(largest);
      const centred = rings.map(r => r.map(([x, y]) => [x - c.x, y - c.y]));
      const fit = footprintFit(centred, bw / 2, bd / 2, required);
      if (fit.outside) {
        issues.push(`Footprint ${bw} x ${bd} m does not fit inside the parcel when centred on it`);
      } else if (!fit.fits) {
        issues.push(`Footprint comes within ${fit.clearance.toFixed(1)} m of the parcel boundary; ${required} m setback required`);
      }
      notes.push(`Setbacks applied as ${required} m all round, because the frontage is not in the data. The footprint is centred on the parcel centroid.`);
    } else if (found.parcelSize) {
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
