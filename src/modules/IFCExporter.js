/**
 * TPT Building Designer - IFC BIM Exporter
 *
 * Writes an IFC4 (STEP, ISO 10303-21) file: project, site, building, one storey per floor,
 * and a rectangular slab per storey, with the spatial structure related correctly.
 *
 * Coarse by design: slabs are plain extruded rectangles, with no columns, walls or
 * cores yet. Every entity is written, and each reference is to an ID returned when that
 * entity was written, so the file has no dangling references.
 */

import { v4 as uuidv4 } from 'uuid';

const IFC_BASE64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
const SLAB_THICKNESS_M = 0.3;

/** IFC GlobalId: a UUID packed into 22 characters of the IFC base-64 alphabet. */
export function compressGuid(uuid) {
  let n = BigInt('0x' + uuid.replace(/-/g, ''));
  let out = '';
  for (let i = 0; i < 22; i++) {
    out = IFC_BASE64[Number(n & 63n)] + out;
    n >>= 6n;
  }
  return out;
}

/** STEP string literal: single quotes are doubled. */
const str = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;

/** STEP real: always has a decimal point. Non-finite or missing values become 0. */
const real = (n) => {
  const v = Number.isFinite(Number(n)) ? Number(n) : 0;
  return Number.isInteger(v) ? `${v}.` : String(v);
};

/** Accumulates STEP entities and hands out their IDs. */
class StepWriter {
  constructor() {
    this.lines = [];
    this.nextId = 1;
  }

  add(type, args) {
    const id = this.nextId++;
    this.lines.push(`#${id}=${type}(${args.join(',')});`);
    return id;
  }

  body() {
    return this.lines.join('\n');
  }
}

export class IFCExporter {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  generateIFC() {
    const p = this.building.parameters ?? {};
    const w = new StepWriter();
    const ref = (id) => `#${id}`;
    const guid = () => str(compressGuid(uuidv4()));

    // Units and geometric context
    const lengthUnit = w.add('IFCSIUNIT', ['*', '.LENGTHUNIT.', '$', '.METRE.']);
    const areaUnit = w.add('IFCSIUNIT', ['*', '.AREAUNIT.', '$', '.SQUARE_METRE.']);
    const volumeUnit = w.add('IFCSIUNIT', ['*', '.VOLUMEUNIT.', '$', '.CUBIC_METRE.']);
    const units = w.add('IFCUNITASSIGNMENT', [`(${[lengthUnit, areaUnit, volumeUnit].map(ref).join(',')})`]);

    const origin = w.add('IFCCARTESIANPOINT', ['(0.,0.,0.)']);
    const worldAxis = w.add('IFCAXIS2PLACEMENT3D', [ref(origin), '$', '$']);
    const context = w.add('IFCGEOMETRICREPRESENTATIONCONTEXT', ['$', "'Model'", '3', '1.E-05', ref(worldAxis), '$']);
    const bodyContext = w.add('IFCGEOMETRICREPRESENTATIONSUBCONTEXT', ["'Body'", "'Model'", '*', '*', '*', '*', ref(context), '$', '.MODEL_VIEW.', '$']);

    // Shared extrusion parts for every slab: rectangle centred on the plate, extruded up
    const plateW = real(p.buildingWidth);
    const plateD = real(p.buildingDepth);
    const profilePoint = w.add('IFCCARTESIANPOINT', [`(${real((p.buildingWidth ?? 0) / 2)},${real((p.buildingDepth ?? 0) / 2)})`]);
    const profileAxis = w.add('IFCAXIS2PLACEMENT2D', [ref(profilePoint), '$']);
    const profile = w.add('IFCRECTANGLEPROFILEDEF', ['.AREA.', '$', ref(profileAxis), plateW, plateD]);
    const extrudeAxis = w.add('IFCAXIS2PLACEMENT3D', [ref(origin), '$', '$']);
    const extrudeDir = w.add('IFCDIRECTION', ['(0.,0.,1.)']);

    // Project, site and building
    const project = w.add('IFCPROJECT', [
      guid(), '$', str('TPT Building Project'), str('Parametrically generated building'),
      '$', '$', '$', `(${ref(context)})`, ref(units),
    ]);

    const sitePlacement = w.add('IFCLOCALPLACEMENT', ['$', ref(worldAxis)]);
    const site = w.add('IFCSITE', [
      guid(), '$', str('Site'),
      str(`Reference location ${real(p.latitude)}, ${real(p.longitude)}`),
      '$', ref(sitePlacement), '$', '$', '.ELEMENT.', '$', '$', '$', '$', '$',
    ]);

    const buildingPlacement = w.add('IFCLOCALPLACEMENT', [ref(sitePlacement), ref(worldAxis)]);
    const building = w.add('IFCBUILDING', [
      guid(), '$', str('Building'), str(`${p.storeys ?? this.building.floors.length} storey building`),
      '$', ref(buildingPlacement), '$', '$', '.ELEMENT.', '$', '$', '$',
    ]);

    // One storey and one slab per floor
    const storeys = [];
    for (const floor of this.building.floors ?? []) {
      const elevation = Number(floor.elevation) || 0;
      const elevationPoint = w.add('IFCCARTESIANPOINT', [`(0.,0.,${real(elevation)})`]);
      const elevationAxis = w.add('IFCAXIS2PLACEMENT3D', [ref(elevationPoint), '$', '$']);
      const storeyPlacement = w.add('IFCLOCALPLACEMENT', [ref(buildingPlacement), ref(elevationAxis)]);
      const storey = w.add('IFCBUILDINGSTOREY', [
        guid(), '$', str(`Level ${floor.level}`), str(`${floor.type ?? ''} floor`),
        '$', ref(storeyPlacement), '$', '$', '.ELEMENT.', real(elevation),
      ]);
      storeys.push(storey);

      const extrusion = w.add('IFCEXTRUDEDAREASOLID', [
        ref(profile), ref(extrudeAxis), ref(extrudeDir), real(SLAB_THICKNESS_M),
      ]);
      const bodyRep = w.add('IFCSHAPEREPRESENTATION', [ref(bodyContext), "'Body'", "'SweptSolid'", `(${ref(extrusion)})`]);
      const shape = w.add('IFCPRODUCTDEFINITIONSHAPE', ['$', '$', `(${ref(bodyRep)})`]);
      const slabPlacement = w.add('IFCLOCALPLACEMENT', [ref(storeyPlacement), ref(worldAxis)]);
      const slab = w.add('IFCSLAB', [
        guid(), '$', str(`Slab level ${floor.level}`), str('Floor slab'),
        '$', ref(slabPlacement), ref(shape), '$', '.FLOOR.',
      ]);

      w.add('IFCRELCONTAINEDINSPATIALSTRUCTURE', [
        guid(), '$', str('Slab containment'), '$', `(${ref(slab)})`, ref(storey),
      ]);
    }

    // Spatial hierarchy: project > site > building > storeys
    w.add('IFCRELAGGREGATES', [guid(), '$', str('Project contains site'), '$', ref(project), `(${ref(site)})`]);
    w.add('IFCRELAGGREGATES', [guid(), '$', str('Site contains building'), '$', ref(site), `(${ref(building)})`]);
    if (storeys.length) {
      w.add('IFCRELAGGREGATES', [
        guid(), '$', str('Building contains storeys'), '$', ref(building), `(${storeys.map(ref).join(',')})`,
      ]);
    }

    const timestamp = new Date().toISOString();
    return [
      'ISO-10303-21;',
      'HEADER;',
      "FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0]'),'2;1');",
      `FILE_NAME(${str(`Building_${this.building.id ?? 'model'}.ifc`)},${str(timestamp)},('TPT Building Designer'),('TPT'),'IFCExporter 1.1','TPT Building Designer','');`,
      "FILE_SCHEMA(('IFC4'));",
      'ENDSEC;',
      '',
      'DATA;',
      w.body(),
      'ENDSEC;',
      'END-ISO-10303-21;',
      '',
    ].join('\n');
  }

  exportToFile(_filename) {
    return this.generateIFC();
  }
}

export default IFCExporter;
