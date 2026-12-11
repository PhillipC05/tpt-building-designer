/**
 * Tests for the floor service routing used by the Floor Layout Viewer,
 * and for the amenity floor layouts it displays.
 */

import { describe, it, expect } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';
import { FloorPlanGenerator } from '../src/modules/FloorPlanGenerator.js';
import { buildServiceRoutes, classifyElement, serviceHeights } from '../src/modules/FloorServiceRoutes.js';

const ALL_TRADES = ['structural', 'electrical', 'plumbing', 'mechanical', 'fire'];

function planFor(model, level) {
    return new FloorPlanGenerator(model).generateFloorPlan(level, { includeLayers: ALL_TRADES });
}

describe('classifyElement', () => {
    it('maps plan element types to viewer layers', () => {
        expect(classifyElement({ type: 'WALL' })).toBe('architecture');
        expect(classifyElement({ type: 'SHAFT' })).toBe('architecture');
        expect(classifyElement({ type: 'COLUMN' })).toBe('structure');
        expect(classifyElement({ type: 'BEAM' })).toBe('structure');
        expect(classifyElement({ type: 'LIGHT' })).toBe('electrical');
        expect(classifyElement({ type: 'FLOOR_WASTE' })).toBe('plumbing');
        expect(classifyElement({ type: 'DIFFUSER' })).toBe('mechanical');
        expect(classifyElement({ type: 'SPRINKLER' })).toBe('fire');
        expect(classifyElement({ type: 'CARDIO_MACHINE' })).toBe('fitout');
    });

    it('leaves out elements that are not drawn on plan', () => {
        expect(classifyElement({ type: 'WINDOW' })).toBeNull();
        expect(classifyElement({ type: 'EXTERIOR_WALL' })).toBeNull();
    });
});

describe('serviceHeights', () => {
    it('stacks the ceiling void from drainage up to the slab in order', () => {
        const z = serviceHeights(3.9);
        const order = [z.drainage, z.ceiling, z.fire, z.electrical, z.mechanical, z.top];
        const sorted = [...order].sort((a, b) => a - b);
        expect(order).toEqual(sorted);
        expect(z.top).toBe(3.9);
    });
});

describe('buildServiceRoutes', () => {
    const model = new BuildingModel({
        storeys: 10,
        buildingWidth: 30,
        buildingDepth: 24,
        facadeGridX: 6,
        facadeGridY: 6,
    });
    const level = 3;
    const floorHeight = model.floors[level].height;
    const plan = planFor(model, level);
    const result = buildServiceRoutes(plan, floorHeight);
    const halfW = plan.dimensions.width / 2 + 0.01;
    const halfD = plan.dimensions.depth / 2 + 0.01;

    it('runs a drop from the service run to every light, diffuser and sprinkler head', () => {
        const count = (type) => plan.elements.filter(e => e.type === type).length;
        expect(result.summary.electrical.drops).toBe(count('LIGHT'));
        expect(result.summary.mechanical.drops).toBe(count('DIFFUSER'));
        expect(result.summary.fire.drops).toBe(count('SPRINKLER'));
    });

    it('produces runs for every trade that has fixtures', () => {
        for (const trade of ['electrical', 'plumbing', 'mechanical', 'fire']) {
            expect(result.summary[trade].runs).toBeGreaterThan(0);
            expect(result.summary[trade].lengthM).toBeGreaterThan(0);
        }
    });

    it('keeps every route inside the floor plate', () => {
        for (const r of result.routes) {
            for (const p of r.points) {
                expect(Math.abs(p.x)).toBeLessThanOrEqual(halfW);
                expect(Math.abs(p.y)).toBeLessThanOrEqual(halfD);
            }
        }
    });

    it('places horizontal mains at their trade height and drops down to the ceiling', () => {
        const z = result.heights;
        const electricalMain = result.routes.find(r => r.trade === 'electrical' && r.kind === 'main');
        expect(electricalMain.points.every(p => p.z === z.electrical)).toBe(true);

        const drop = result.routes.find(r => r.kind === 'drop' && r.trade === 'fire');
        expect(drop.points[1].z).toBe(z.ceiling);
    });

    it('keeps summary lengths consistent with the individual runs', () => {
        for (const trade of ['electrical', 'plumbing', 'mechanical', 'fire']) {
            const sum = result.routes
                .filter(r => r.trade === trade && ['main', 'branch', 'feeder'].includes(r.kind))
                .reduce((s, r) => s + r.length, 0);
            expect(Math.abs(result.summary[trade].lengthM - sum)).toBeLessThan(0.05);
        }
    });

    it('gives every run a readable label', () => {
        expect(result.routes.every(r => /m$/.test(r.label))).toBe(true);
    });
});

describe('amenity floor layouts', () => {
    it('draws the amenity layout for an amenity floor', () => {
        const model = new BuildingModel({ storeys: 10 });
        model.setFloorAmenity(4, 'gym');
        const plan = planFor(model, 4);
        expect(plan.elements.some(e => e.type === 'CARDIO_MACHINE')).toBe(true);
    });

    it('keeps the office layout for a standard floor', () => {
        const model = new BuildingModel({ storeys: 10 });
        const plan = planFor(model, 4);
        expect(plan.elements.some(e => e.type === 'CARDIO_MACHINE')).toBe(false);
        expect(plan.elements.some(e => e.layer === 'CORRIDOR')).toBe(true);
    });
});
