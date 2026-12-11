/**
 * Regression tests for the platform review fixes:
 * tender HTML escaping, tender return validation, and the HTTP API behaviour
 * (JSON errors without stack traces, DXF and PDF exports, CORS, redirects).
 *
 * The API tests start the real server in a child process on a spare port.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BuildingModel } from '../src/core/BuildingModel.js';
import SubcontractorTenderEngine, { escapeHtml } from '../src/modules/SubcontractorTenderEngine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3937;
const BASE = `http://127.0.0.1:${PORT}`;

describe('escapeHtml', () => {
    it('escapes markup characters and tolerates missing values', () => {
        expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
        expect(escapeHtml(undefined)).toBe('');
    });
});

describe('tender HTML escaping', () => {
    const building = new BuildingModel({ storeys: 10 });
    const engine = new SubcontractorTenderEngine(building);

    it('escapes project metadata so it cannot inject markup', () => {
        const html = engine.generateTenderHTML('STRUCTURAL', {
            name: '<script>alert(1)</script>',
            client: '"><img src=x onerror=alert(2)>',
        });
        expect(html).not.toContain('<script>alert(1)');
        expect(html).not.toContain('<img src=x');
        expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    });

    it('keeps the embedded item data free of raw markup characters', () => {
        const html = engine.generateTenderHTML('STRUCTURAL', {});
        const itemsLine = html.split('\n').find(line => line.startsWith('const ITEMS'));
        expect(itemsLine).toBeDefined();
        expect(itemsLine).not.toMatch(/[<>&]/);
    });
});

describe('parseTenderReturn validation', () => {
    const engine = new SubcontractorTenderEngine(new BuildingModel({ storeys: 10 }));

    it('sums numeric line totals', () => {
        const parsed = engine.parseTenderReturn({
            trade: 'STRUCTURAL', lineItems: [{ code: 'A', total: 10.5 }, { code: 'B', total: 4.5 }],
        });
        expect(parsed.totalPrice).toBe(15);
    });

    it('rejects a non-numeric line total instead of concatenating it', () => {
        expect(() => engine.parseTenderReturn({
            trade: 'STRUCTURAL', lineItems: [{ code: 'A', total: 'abc' }],
        })).toThrow(TypeError);
    });
});

describe('server port handling', () => {
    it('refuses an invalid --port value with exit code 1', () => {
        const result = spawnSync(process.execPath, ['server.js', '--port', 'abc'], { cwd: ROOT, encoding: 'utf8' });
        expect(result.status).toBe(1);
        expect(result.stderr).toMatch(/Invalid port/);
    });
});

describe('HTTP API', () => {
    let server;
    let stderr = '';

    beforeAll(async () => {
        server = spawn(process.execPath, ['server.js'], {
            cwd: ROOT,
            env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        server.stderr.on('data', chunk => { stderr += chunk; });
        const deadline = Date.now() + 20000;
        for (;;) {
            try {
                const res = await fetch(`${BASE}/api/v1/health`);
                if (res.ok) break;
            } catch {
                // not listening yet
            }
            if (Date.now() > deadline) throw new Error(`server did not start: ${stderr}`);
            await new Promise(r => setTimeout(r, 200));
        }
    }, 30000);

    afterAll(() => {
        server?.kill();
    });

    const post = (route, body, raw = false) => fetch(`${BASE}/api/v1${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: raw ? body : JSON.stringify(body),
    });

    it('returns JSON errors without a stack trace', async () => {
        const res = await post('/generate-trade-report', { trade: 'NOT_A_TRADE' });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.success).toBe(false);
        expect(json).not.toHaveProperty('stack');
    });

    it('returns a JSON 400 for malformed request bodies', async () => {
        const res = await post('/generate', '{"storeys":', true);
        expect(res.status).toBe(400);
        expect(res.headers.get('content-type')).toMatch(/application\/json/);
        expect(await res.json()).toMatchObject({ success: false });
    });

    it('rejects an unknown region on the routes that accept one', async () => {
        const res = await post('/export-dxf', { type: 'floor', parameters: { region: 'XX' } });
        expect(res.status).toBe(400);
    });

    it('exports a floor DXF using the parameters it is sent', async () => {
        const res = await post('/export-dxf', {
            type: 'floor', level: 2, parameters: { storeys: 12, buildingWidth: 30, buildingDepth: 20 },
        });
        expect(res.status).toBe(200);
        const dxf = await res.text();
        expect(dxf).toMatch(/SECTION/);
    });

    it('rejects a trade PDF request without a bill of quantities', async () => {
        const res = await post('/export-trade-pdf', { trade: 'Structure', data: {} });
        expect(res.status).toBe(400);
        expect(await res.json()).toMatchObject({ success: false });
    });

    it('exports a trade PDF for a valid bill of quantities', async () => {
        const res = await post('/export-trade-pdf', {
            trade: 'Structure',
            data: {
                totalCost: 1000,
                items: 1,
                boq: {
                    lineItems: [{
                        description: 'Concrete – grade “40”', quantity: 2, unit: 'm³',
                        unitCost: 500, totalCost: 1000,
                    }],
                },
            },
        });
        expect(res.status).toBe(200);
        const bytes = Buffer.from(await res.arrayBuffer());
        expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
    });

    it('rejects a tender return with a non-numeric total', async () => {
        const res = await post('/parse-tender-return', {
            tenderReturnJSON: JSON.stringify({ trade: 'STRUCTURAL', lineItems: [{ code: 'A', total: 'abc' }] }),
        });
        expect(res.status).toBe(400);
    });

    it('does not send CORS headers to a foreign origin', async () => {
        const res = await fetch(`${BASE}/api/v1/health`, { headers: { Origin: 'https://example.com' } });
        expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });

    it('serves the three.js and pdf-lib builds locally, so the GUI works offline', async () => {
        const three = await fetch(`${BASE}/vendor/three/build/three.module.js`);
        expect(three.status).toBe(200);
        expect(await three.text()).toMatch(/export/);
        const orbit = await fetch(`${BASE}/vendor/three/examples/jsm/controls/OrbitControls.js`);
        expect(orbit.status).toBe(200);
        const pdf = await fetch(`${BASE}/vendor/pdf-lib/pdf-lib.esm.js`);
        expect(pdf.status).toBe(200);
    });

    it('lists the typology templates with labels and parameters, without the region inside them', async () => {
        const res = await fetch(`${BASE}/api/v1/templates`);
        expect(res.status).toBe(200);
        const { templates } = await res.json();
        expect(templates.length).toBeGreaterThanOrEqual(4);
        for (const t of templates) {
            expect(t.label).not.toBe(t.id);
            expect(t.parameters).not.toHaveProperty('region');
            expect(t.parameters.storeys).toBeGreaterThan(0);
        }
    });

    it('exports an IFC4 STEP file for the building', async () => {
        const res = await post('/export-ifc', { parameters: { storeys: 6, buildingWidth: 20, buildingDepth: 15 } });
        expect(res.status).toBe(200);
        const text = await res.text();
        expect(text.startsWith('ISO-10303-21;')).toBe(true);
        expect(text).toMatch(/IFCPROJECT\(/);
    });

    it('serves an OpenAPI description that covers every route the server registers', async () => {
        const res = await fetch(`${BASE}/api/v1/openapi.json`);
        expect(res.status).toBe(200);
        const spec = await res.json();
        expect(spec.openapi).toMatch(/^3\./);
        for (const [route, ops] of Object.entries(spec.paths)) {
            for (const op of Object.values(ops)) {
                expect(op.responses, `${route} needs responses`).toBeTruthy();
            }
        }
        // Every v1.get/v1.post registered in server.js must be documented, and nothing extra
        const source = readFileSync(path.join(ROOT, 'server.js'), 'utf8');
        const registered = [...source.matchAll(/v1\.(?:get|post)\('([^']+)'/g)]
            .map(m => m[1])
            .filter(r => r !== '/openapi.json');
        expect([...registered].sort()).toEqual(Object.keys(spec.paths).sort());
    });

    it('keeps the query string when redirecting old /api paths', async () => {
        const res = await fetch(`${BASE}/api/health?check=1`, { redirect: 'manual' });
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe('/api/v1/health?check=1');
    });
});
