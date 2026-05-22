/**
 * Unit tests for BuildingModel core
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';

describe('BuildingModel', () => {
    let model;

    beforeEach(() => {
        model = new BuildingModel();
    });

    describe('Construction', () => {
        it('should create with default parameters', () => {
            expect(model).toBeDefined();
            expect(model.id).toBeDefined();
            expect(model.parameters.storeys).toBe(60);
            expect(model.parameters.buildingWidth).toBe(42);
            expect(model.parameters.buildingDepth).toBe(42);
            expect(model.parameters.typicalFloorHeight).toBe(3.9);
        });

        it('should accept custom parameters', () => {
            const custom = new BuildingModel({
                storeys: 30,
                buildingWidth: 50,
                buildingDepth: 40,
                typicalFloorHeight: 4.0
            });
            expect(custom.parameters.storeys).toBe(30);
            expect(custom.parameters.buildingWidth).toBe(50);
        });

        it('should generate unique IDs', () => {
            const model2 = new BuildingModel();
            expect(model.id).not.toBe(model2.id);
        });
    });

    describe('Parameter Validation', () => {
        it('should clamp negative storeys to minimum', () => {
            model.updateParameter('storeys', -5);
            expect(model.parameters.storeys).toBe(1);
        });

        it('should clamp excessive storeys', () => {
            model.updateParameter('storeys', 999);
            expect(model.parameters.storeys).toBe(250);
        });

        it('should validate building width range', () => {
            model.updateParameter('buildingWidth', 0.5);
            expect(model.parameters.buildingWidth).toBe(5);
        });

        it('should validate floor height range', () => {
            model.updateParameter('typicalFloorHeight', 0.5);
            expect(model.parameters.typicalFloorHeight).toBe(2.4);
        });

        it('should accept valid custom parameters', () => {
            const result = model.updateParameters({
                storeys: 45,
                buildingWidth: 30,
                coreRatio: 0.25
            });
            expect(result.changed).toBe(3);
            expect(result.warnings.length).toBe(0);
        });

        it('should report validation warnings', () => {
            const result = model.updateParameters({
                storeys: -1,
                coreRatio: 999
            });
            expect(result.warnings.length).toBeGreaterThan(0);
        });

        it('should handle string numbers', () => {
            const result = BuildingModel.validateParam('storeys', '50');
            expect(result.valid).toBe(true);
            expect(result.value).toBe(50);
        });

        it('should reject NaN values', () => {
            const result = BuildingModel.validateParam('storeys', 'abc');
            expect(result.valid).toBe(false);
            expect(result.value).toBe(60);
        });
    });

    describe('Derived Properties', () => {
        it('should calculate total height correctly', () => {
            const expected = 6 + (56 * 3.9) + (3 * 5.5) + 4;
            expect(model.totalHeight).toBeCloseTo(expected, 1);
        });

        it('should calculate gross floor area', () => {
            const expected = 42 * 42 * 60;
            expect(model.grossFloorArea).toBe(expected);
        });

        it('should calculate net lettable area', () => {
            const expected = (42 * 42 * 60) * (1 - 0.22);
            expect(model.netLettableArea).toBeCloseTo(expected, 0);
        });

        it('should recalculate on parameter update', () => {
            const originalHeight = model.totalHeight;
            model.updateParameter('storeys', 80);
            expect(model.totalHeight).not.toBe(originalHeight);
            expect(model.totalHeight).toBeGreaterThan(originalHeight);
        });

        it('should generate correct number of floors', () => {
            expect(model.floors.length).toBe(61);
        });

        it('should include ground floor at level 0', () => {
            expect(model.floors[0].type).toBe('GROUND');
        });

        it('should include mechanical floors at intervals', () => {
            expect(model.floors[15].type).toBe('MECHANICAL');
            expect(model.floors[30].type).toBe('MECHANICAL');
            expect(model.floors[45].type).toBe('MECHANICAL');
        });

        it('should mark top floor as roof', () => {
            expect(model.floors[60].type).toBe('ROOF');
        });
    });

    describe('Floor Amenities', () => {
        it('should assign amenity to a floor', () => {
            model.setFloorAmenity(10, 'restaurant');
            expect(model.floors[10].amenityType).toBe('restaurant');
            expect(model.floors[10].type).toBe('AMENITY');
        });

        it('should clear floor amenity', () => {
            model.setFloorAmenity(10, 'gym');
            model.clearFloorAmenity(10);
            expect(model.floors[10].amenityType).toBeNull();
        });

        it('should list assigned amenities', () => {
            model.setFloorAmenity(5, 'retail');
            model.setFloorAmenity(10, 'gym');
            const amenities = model.getAmenities();
            expect(amenities.length).toBe(2);
        });

        it('should throw on invalid floor level', () => {
            expect(() => model.setFloorAmenity(999, 'retail')).toThrow();
        });

        it('should support custom amenities', () => {
            model.setCustomAmenity(20, 'Observatory Deck', { capacity: 200 });
            expect(model.floors[20].customAmenity.name).toBe('Observatory Deck');
            expect(model.floors[20].customAmenity.capacity).toBe(200);
        });
    });

    describe('Floor Layout Generation', () => {
        it('should generate floor layout for valid level', () => {
            const layout = model.generateFloorLayout(10);
            expect(layout.level).toBe(10);
            expect(layout.building.width).toBe(42);
            expect(layout.core).toBeDefined();
            expect(layout.columns.length).toBeGreaterThan(0);
        });

        it('should handle out-of-range level gracefully', () => {
            const layout = model.generateFloorLayout(999);
            expect(layout).toBeDefined();
        });

        it('should include circulation details', () => {
            const layout = model.generateFloorLayout(5);
            expect(layout.circulation.corridorWidth).toBe(1.8);
            expect(layout.circulation.fireEscapeCount).toBe(4);
        });
    });

    describe('Export', () => {
        it('should export model data', () => {
            const data = model.exportModel();
            expect(data.id).toBe(model.id);
            expect(data.parameters).toBeDefined();
            expect(data.totalHeight).toBe(model.totalHeight);
            expect(data.grossFloorArea).toBe(model.grossFloorArea);
            expect(data.embodiedCarbon).toBeDefined();
            expect(data.floors).toBeDefined();
        });

        it('should include carbon breakdown in export', () => {
            const data = model.exportModel();
            expect(data.embodiedCarbon.breakdown).toBeDefined();
            expect(data.embodiedCarbon.breakdown.concrete).toBeGreaterThan(0);
            expect(data.embodiedCarbon.comparison.equivalentCars).toBeGreaterThan(0);
        });
    });
});