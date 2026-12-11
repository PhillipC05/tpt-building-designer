/**
 * Typology templates in examples/templates/ must build without validation problems,
 * and the CLI listing flags must run.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BuildingModel } from '../src/core/BuildingModel.js';
import { REGION_CODES } from '../src/core/RequestValidation.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = path.join(ROOT, 'examples', 'templates');
const templates = readdirSync(TEMPLATE_DIR).filter(f => f.endsWith('.json') && f !== 'index.json').sort();

describe('typology templates', () => {
    it('ships at least one template per typology', () => {
        expect(templates.length).toBeGreaterThanOrEqual(4);
    });

    for (const file of templates) {
        it(`${file} builds with no warnings and a known region`, () => {
            const { region, ...parameters } = JSON.parse(readFileSync(path.join(TEMPLATE_DIR, file), 'utf8'));
            expect(REGION_CODES).toContain(region);
            const building = new BuildingModel(parameters);
            expect(building.getValidationWarnings()).toEqual([]);
            expect(building.parameters.storeys).toBe(parameters.storeys);
        });
    }
});

// The CLI loads every module before it can print, which takes a few seconds on a busy run
const CLI_TIMEOUT_MS = 60000;

describe('CLI listing flags', () => {
    it('--list-regions prints region codes', () => {
        const out = execFileSync(process.execPath, ['src/cli.js', '--list-regions'], { cwd: ROOT, encoding: 'utf8' });
        expect(out).toMatch(/^NZ\s/m);
        expect(out).toMatch(/^UK\s/m);
    }, CLI_TIMEOUT_MS);

    it('--list-examples shows the starters and templates', () => {
        const out = execFileSync(process.execPath, ['src/cli.js', '--list-examples'], { cwd: ROOT, encoding: 'utf8' });
        expect(out).toMatch(/auckland-60-storey\.json/);
        expect(out).toMatch(/office-mid-rise-8-storey\.json/);
    }, CLI_TIMEOUT_MS);
});
