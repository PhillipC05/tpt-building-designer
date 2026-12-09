/**
 * DXF Exporter
 * Generates DXF R2000 format files (plain text, no external library required).
 * Produces floor plan drawings and site plan from BuildingModel geometry.
 *
 * DXF coordinate units: metres.
 * Layers: STRUCTURE, CORE, COLUMNS, FACADE, DIMENSIONS, TEXT
 */

export default class DXFExporter {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  exportFloorPlan(level = 1) {
    const floor = this.building.floors.find(f => f.level === level);
    const p = this.building.parameters;
    const coreSize = Math.sqrt(this.building.floorArea * p.coreRatio);

    const entities = [];

    // Building outline (FACADE layer)
    const hw = p.buildingWidth / 2;
    const hd = p.buildingDepth / 2;
    entities.push(...this._lwpolyline([
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]
    ], 'FACADE', true));

    // Core outline (CORE layer)
    const hc = coreSize / 2;
    entities.push(...this._lwpolyline([
      [-hc, -hc], [hc, -hc], [hc, hc], [-hc, hc]
    ], 'CORE', true));

    // Columns on structural grid (COLUMNS layer)
    const colSpacingX = 4.2;
    const colSpacingY = 4.2;
    const colSize = 0.6;
    const numColX = Math.floor(p.buildingWidth / colSpacingX);
    const numColY = Math.floor(p.buildingDepth / colSpacingY);

    for (let cx = 0; cx <= numColX; cx++) {
      for (let cy = 0; cy <= numColY; cy++) {
        const x = -hw + cx * colSpacingX;
        const y = -hd + cy * colSpacingY;
        // Skip columns inside core
        if (Math.abs(x) < hc - 0.3 && Math.abs(y) < hc - 0.3) continue;
        entities.push(...this._lwpolyline([
          [x - colSize / 2, y - colSize / 2],
          [x + colSize / 2, y - colSize / 2],
          [x + colSize / 2, y + colSize / 2],
          [x - colSize / 2, y + colSize / 2]
        ], 'COLUMNS', true));
      }
    }

    // Structural slab hatching lines (STRUCTURE layer — dashed)
    // Just show beam grid lines
    for (let cx = 0; cx <= numColX; cx++) {
      const x = -hw + cx * colSpacingX;
      entities.push(this._line(x, -hd, x, hd, 'STRUCTURE'));
    }
    for (let cy = 0; cy <= numColY; cy++) {
      const y = -hd + cy * colSpacingY;
      entities.push(this._line(-hw, y, hw, y, 'STRUCTURE'));
    }

    // Key dimensions (DIMENSIONS layer)
    // Width dimension below building
    entities.push(this._linearDim(-hw, -hd - 3, hw, -hd - 3, p.buildingWidth.toFixed(1) + 'm', 'DIMENSIONS'));
    // Depth dimension to the right
    entities.push(this._linearDim(hw + 3, -hd, hw + 3, hd, p.buildingDepth.toFixed(1) + 'm', 'DIMENSIONS'));

    // Title text
    const floorLabel = floor ? `Level ${floor.level} — ${floor.type}` : `Level ${level}`;
    entities.push(this._text(0, hd + 4, 1.0, floorLabel, 'TEXT'));
    entities.push(this._text(0, hd + 2.5, 0.6, `${p.buildingWidth}m × ${p.buildingDepth}m  |  Typical Floor Area: ${Math.round(this.building.floorArea)}m²`, 'TEXT'));

    return this._buildDXF(entities, `Floor Plan — Level ${level}`);
  }

  exportSitePlan() {
    const p = this.building.parameters;
    const hw = p.buildingWidth / 2;
    const hd = p.buildingDepth / 2;
    const setback = 6; // assumed setback from boundary

    const entities = [];

    // Site boundary
    const sb = Math.max(hw, hd) * 2 + setback;
    entities.push(...this._lwpolyline([
      [-sb, -sb], [sb, -sb], [sb, sb], [-sb, sb]
    ], 'TEXT', true));

    // Building footprint
    entities.push(...this._lwpolyline([
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]
    ], 'FACADE', true));

    // Setback lines (dashed — TEXT layer used as annotation)
    const sethw = hw + setback;
    const sethd = hd + setback;
    entities.push(...this._lwpolyline([
      [-sethw, -sethd], [sethw, -sethd], [sethw, sethd], [-sethw, sethd]
    ], 'DIMENSIONS', true));

    // Compass north arrow (simplified)
    entities.push(this._line(sb - 2, sb - 6, sb - 2, sb - 2, 'TEXT'));
    entities.push(this._text(sb - 2.5, sb - 1, 0.8, 'N', 'TEXT'));

    // Dimensions
    entities.push(this._linearDim(-hw, -hd - 3, hw, -hd - 3, p.buildingWidth.toFixed(1) + 'm', 'DIMENSIONS'));
    entities.push(this._linearDim(hw + 3, -hd, hw + 3, hd, p.buildingDepth.toFixed(1) + 'm', 'DIMENSIONS'));

    // Labels
    entities.push(this._text(0, 0, 0.7, 'BUILDING FOOTPRINT', 'TEXT'));
    entities.push(this._text(0, -hd - 1, 0.5, `${p.buildingWidth}m × ${p.buildingDepth}m = ${Math.round(this.building.floorArea)}m²`, 'TEXT'));
    entities.push(this._text(0, hd + 4, 1.0, 'SITE PLAN', 'TEXT'));
    entities.push(this._text(0, hd + 2.5, 0.6, `${this.building.parameters.storeys} Storeys  |  H = ${this.building.totalHeight.toFixed(1)}m`, 'TEXT'));

    return this._buildDXF(entities, 'Site Plan');
  }

  // ─── DXF file builder ─────────────────────────────────────────────────────

  _buildDXF(entities, _title) {
    const layers = [
      { name: 'STRUCTURE',  color: 7  },  // white/black
      { name: 'CORE',       color: 8  },  // dark grey
      { name: 'COLUMNS',    color: 5  },  // blue
      { name: 'FACADE',     color: 1  },  // red
      { name: 'DIMENSIONS', color: 3  },  // green
      { name: 'TEXT',       color: 2  }   // yellow
    ];

    const layerDefs = layers.map(l =>
      `  0\nLAYER\n  2\n${l.name}\n 70\n     0\n 62\n     ${l.color}\n  6\nCONTINUOUS`
    ).join('\n');

    return [
      '  0\nSECTION',
      '  2\nHEADER',
      '  9\n$ACADVER\n  1\nAC1015',   // R2000
      '  9\n$INSUNITS\n 70\n4',       // metres
      '  9\n$EXTMIN\n 10\n-200\n 20\n-200\n 30\n0',
      '  9\n$EXTMAX\n 10\n 200\n 20\n 200\n 30\n0',
      '  0\nENDSEC',

      '  0\nSECTION',
      '  2\nTABLES',
      '  0\nTABLE',
      '  2\nLAYER',
      ' 70\n    ' + layers.length,
      layerDefs,
      '  0\nENDTAB',
      '  0\nENDSEC',

      '  0\nSECTION',
      '  2\nENTITIES',
      ...entities,
      '  0\nENDSEC',
      '  0\nEOF'
    ].join('\n');
  }

  // ─── Entity builders ──────────────────────────────────────────────────────

  _lwpolyline(points, layer, closed = false) {
    const flag = closed ? 1 : 0;
    const lines = [
      '  0\nLWPOLYLINE',
      '  8\n' + layer,
      ' 90\n' + points.length,
      ' 70\n' + flag
    ];
    points.forEach(([x, y]) => {
      lines.push(' 10\n' + x.toFixed(4));
      lines.push(' 20\n' + y.toFixed(4));
    });
    return lines;
  }

  _line(x1, y1, x2, y2, layer) {
    return [
      '  0\nLINE',
      '  8\n' + layer,
      ' 10\n' + x1.toFixed(4),
      ' 20\n' + y1.toFixed(4),
      ' 30\n0',
      ' 11\n' + x2.toFixed(4),
      ' 21\n' + y2.toFixed(4),
      ' 31\n0'
    ].join('\n');
  }

  _text(x, y, height, value, layer) {
    return [
      '  0\nTEXT',
      '  8\n' + layer,
      ' 10\n' + x.toFixed(4),
      ' 20\n' + y.toFixed(4),
      ' 30\n0',
      ' 40\n' + height.toFixed(4),
      '  1\n' + value,
      ' 72\n1',  // horizontal: centred
      ' 11\n' + x.toFixed(4),
      ' 21\n' + y.toFixed(4),
      ' 31\n0'
    ].join('\n');
  }

  _linearDim(x1, y1, x2, y2, label, layer) {
    // Simplified: draw witness lines + dim line + text
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const entities = [];
    entities.push(this._line(x1, y1, x2, y2, layer));
    entities.push(this._text(midX, midY + 0.5, 0.5, label, layer));
    return entities.join('\n');
  }
}
