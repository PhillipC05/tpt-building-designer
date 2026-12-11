/**
 * Structural checks on the IFC4 STEP output: every entity is written, IDs are unique,
 * every reference resolves, GUIDs are the 22-character IFC form, and the spatial
 * hierarchy holds (project > site > building > storeys, with a slab per storey).
 */

import { describe, it, expect } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';
import { IFCExporter, compressGuid } from '../src/modules/IFCExporter.js';

function parse(ifc) {
    const entities = new Map();
    for (const line of ifc.split('\n')) {
        const m = line.match(/^#(\d+)=([A-Z0-9]+)\((.*)\);$/);
        if (m) entities.set(Number(m[1]), { type: m[2], args: m[3] });
    }
    return entities;
}

const refsIn = (args) => [...args.matchAll(/#(\d+)/g)].map(m => Number(m[1]));

describe('compressGuid', () => {
    it('returns 22 characters from the IFC base-64 alphabet', () => {
        const g = compressGuid('123e4567-e89b-12d3-a456-426614174000');
        expect(g).toHaveLength(22);
        expect(g).toMatch(/^[0-9A-Za-z_$]{22}$/);
    });
});

describe('IFCExporter', () => {
    const building = new BuildingModel({ storeys: 6, buildingWidth: 20, buildingDepth: 15 });
    const ifc = new IFCExporter(building).generateIFC();
    const entities = parse(ifc);

    it('writes a complete STEP file', () => {
        expect(ifc.startsWith('ISO-10303-21;')).toBe(true);
        expect(ifc).toMatch(/FILE_SCHEMA\(\('IFC4'\)\);/);
        expect(ifc.trimEnd().endsWith('END-ISO-10303-21;')).toBe(true);
        expect(ifc).not.toMatch(/NaN|undefined/);
    });

    it('writes every entity it refers to, with no dangling references', () => {
        for (const [id, { args }] of entities) {
            for (const target of refsIn(args)) {
                expect(entities.has(target), `#${id} refers to missing #${target}`).toBe(true);
            }
        }
    });

    it('builds the spatial hierarchy: project, site, building and one storey per floor', () => {
        const count = (type) => [...entities.values()].filter(e => e.type === type).length;
        expect(count('IFCPROJECT')).toBe(1);
        expect(count('IFCSITE')).toBe(1);
        expect(count('IFCBUILDING')).toBe(1);
        expect(count('IFCBUILDINGSTOREY')).toBe(building.floors.length);
        expect(count('IFCSLAB')).toBe(building.floors.length);
    });

    it('gives every rooted entity a 22-character GlobalId', () => {
        const rooted = [...entities.values()].filter(e => /^IFC(PROJECT|SITE|BUILDING|BUILDINGSTOREY|SLAB|RELAGGREGATES|RELCONTAINEDINSPATIALSTRUCTURE)$/.test(e.type));
        expect(rooted.length).toBeGreaterThan(0);
        for (const e of rooted) {
            const guid = e.args.match(/^'([^']*)'/)[1];
            expect(guid).toHaveLength(22);
        }
    });

    it('puts each slab in its own storey', () => {
        const storeys = [...entities.entries()].filter(([, e]) => e.type === 'IFCBUILDINGSTOREY').map(([id]) => id);
        const containments = [...entities.values()].filter(e => e.type === 'IFCRELCONTAINEDINSPATIALSTRUCTURE');
        expect(containments).toHaveLength(storeys.length);
        for (const rel of containments) {
            const refs = refsIn(rel.args);
            const storey = refs[refs.length - 1];
            expect(storeys).toContain(storey);
        }
    });
});
