/**
 * TPT Building Designer - Floor Layout Viewer
 *
 * Interactive viewer for one floor at a time:
 *   - 2D plan: grid bubbles, dimensions, scale bar, pan/zoom, hover details
 *   - 3D model: orthographic axonometric view (Three.js) of the same floor
 *   - Trade layers (architecture, structure, fit-out, electrical, plumbing,
 *     mechanical, fire) toggled in both views, with indicative service runs
 *
 * Self-contained: builds its own DOM and scoped CSS inside the container it is given.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SmoothZoom } from './SmoothZoom.js';
import { FloorPlanGenerator } from './FloorPlanGenerator.js';
import { LAYER_DEFS, TRADE_KEYS, classifyElement, buildServiceRoutes } from './FloorServiceRoutes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const LAYER_KEYS = ['architecture', 'structure', 'fitout', 'electrical', 'plumbing', 'mechanical', 'fire'];
const LAYER_UI = { ...LAYER_DEFS, grid: { label: 'Grid & dimensions (2D only)', color: '#94a3b8' } };
const PRESETS = {
    all: { label: 'All layers', keys: [...LAYER_KEYS, 'grid'] },
    building: { label: 'Building only', keys: ['architecture', 'structure', 'fitout', 'grid'] },
    services: { label: 'Services only', keys: [...TRADE_KEYS] },
};
const TRADE_SHORT = { electrical: 'Electrical', plumbing: 'Drainage', mechanical: 'Ductwork', fire: 'Sprinkler' };
const TRADE_DASH = { plumbing: '6 3', fire: '2 3' };
const TRADE_MAIN_WIDTH = { electrical: 2.5, plumbing: 2.5, mechanical: 6, fire: 1.8 };
const FLOOR_TYPE_NAMES = {
    GROUND: 'Ground floor', ROOF: 'Roof / plant', MECHANICAL: 'Mechanical plant floor', TYPICAL: 'Typical office',
    office: 'Office', retail: 'Retail / mall', restaurant: 'Restaurant / F&B', gym: 'Gymnasium',
    pool: 'Swimming pool', helipad: 'Roof helipad', hotel: 'Hotel guest rooms', service: 'Service / loading dock',
    storage: 'Storage warehouse', vault: 'Secure vault', carpark: 'Car park', lobby: 'Main lobby',
    endoftrip: 'End-of-trip facilities', fireservices: 'Fire services plant', custom: 'Custom floor',
};

const STYLE = `
.flv{display:flex;flex-direction:column;height:100%;min-height:0;font:13px/1.4 system-ui,sans-serif;color:#1f2937;background:#fff;border-radius:8px;overflow:hidden}
.flv-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #e5e7eb}
.flv-title{font-size:16px;font-weight:700;margin-right:8px}
.flv-btn{border:1px solid #d1d5db;background:#fff;border-radius:4px;padding:4px 9px;cursor:pointer;font:inherit;color:inherit}
.flv-btn:hover{background:#f3f4f6}
.flv-btn.on{background:#1d4ed8;border-color:#1d4ed8;color:#fff}
.flv-btn.warn{background:#ca8a04;border-color:#ca8a04;color:#fff}
.flv-btn.warn:hover{background:#a16207}
.flv-btn:disabled{opacity:.6;cursor:wait}
.flv-select{border:1px solid #d1d5db;border-radius:4px;padding:4px 6px;font:inherit}
.flv-seg{display:inline-flex;border:1px solid #d1d5db;border-radius:4px;overflow:hidden}
.flv-seg .flv-btn{border:0;border-radius:0}
.flv-body{display:flex;flex:1;min-height:0}
.flv-side{width:270px;flex-shrink:0;border-right:1px solid #e5e7eb;padding:14px;overflow-y:auto}
.flv-main{flex:1;min-width:0;display:flex;flex-direction:column}
.flv-tools{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #e5e7eb;background:#f9fafb;flex-wrap:wrap}
.flv-stage{position:relative;flex:1;min-height:0;background:#f8fafc;overflow:hidden;user-select:none}
.flv-stage svg,.flv-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.flv-h{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#6b7280;margin:16px 0 6px}
.flv-h:first-child{margin-top:0}
.flv-presets{display:flex;flex-direction:column;gap:4px}
.flv-presets .flv-btn{text-align:left}
.flv-row{display:flex;align-items:center;gap:8px;padding:3px 0;cursor:pointer}
.flv-sw{width:12px;height:12px;border-radius:3px;flex-shrink:0;display:inline-block}
.flv-count{margin-left:auto;color:#9ca3af;font-size:12px;white-space:nowrap}
.flv-dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:0}
.flv-dl dt{color:#6b7280}
.flv-dl dd{margin:0;text-align:right}
.flv-table{width:100%;border-collapse:collapse;font-size:12px}
.flv-table th,.flv-table td{padding:4px 2px;border-bottom:1px solid #f3f4f6;text-align:right}
.flv-table th:first-child,.flv-table td:first-child{text-align:left}
.flv-note{font-size:12px;color:#6b7280;margin:8px 0 0}
.flv-tip{position:absolute;pointer-events:none;background:rgba(17,24,39,.92);color:#fff;font-size:12px;padding:3px 7px;border-radius:4px;white-space:nowrap;display:none;z-index:2}
.flv-range{width:140px}
@media (max-width:900px){.flv-body{flex-direction:column}.flv-side{width:auto;border-right:0;border-bottom:1px solid #e5e7eb;max-height:40%}}
`;

const ZOOM_MIN_3D = 0.25;
const ZOOM_MAX_3D = 20;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '');
const escapeText = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Grid label sequence: A..Z, AA, AB... */
function gridLabel(i) {
    let s = '';
    let n = i;
    do {
        s = String.fromCharCode(65 + (n % 26)) + s;
        n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return s;
}

function svgEl(tag, attrs = {}, title = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (title) {
        const t = document.createElementNS(SVG_NS, 'title');
        t.textContent = title;
        node.appendChild(t);
    }
    return node;
}

function svgText(x, y, text, attrs = {}) {
    const node = svgEl('text', { x, y, 'font-family': 'system-ui, sans-serif', ...attrs });
    node.textContent = text;
    return node;
}

function shaftColor(purpose) {
    return { MECHANICAL: '#10b981', ELECTRICAL: '#fbbf24', PLUMBING: '#3b82f6' }[purpose] || '#94a3b8';
}

function wallStyle(el) {
    if (el.layer === 'EXTERIOR') return { stroke: '#111827', 'stroke-width': 3 };
    if (String(el.layer).startsWith('CORE')) return { stroke: '#475569', 'stroke-width': 2 };
    return { stroke: '#64748b', 'stroke-width': 1.5 };
}

/** Human-readable name for a plan element, used in hover tooltips. */
function elementLabel(el) {
    if (el.type === 'WALL') return `Wall (${String(el.layer || 'wall').toLowerCase().replace(/_/g, ' ')})`;
    if (el.type === 'SHAFT') return `${cap(el.purpose)} service shaft`;
    return cap(el.type.replace(/_/g, ' '));
}

export class FloorLayoutViewer {
    /**
     * @param {object} building - BuildingModel (with floors[] and parameters)
     * @param {HTMLElement} container - element the viewer builds itself into
     * @param {object} options - { level, onClose }
     */
    constructor(building, container, { level = 20, onClose = () => {} } = {}) {
        this.building = building;
        this.container = container;
        this.onClose = onClose;
        this.level = clamp(level, 0, building.floors.length - 1);
        this.view = '2d';
        this.layers = new Set(PRESETS.all.keys);
        this.zoom = 1;
        this.pan = { x: 0, y: 0 };
        this.wallHeight = null;
        this.cache = new Map();
        this.renderer = null;
        this._sceneDirty = true;
        this._frameDirty = true;
        this._disposed = false;
        this._geoms = [];
        this._mats = new Map();
        this._raf = null;
        this._drag = null;
        this._pendingRender = false;

        this._injectStyle();
        this._buildDom();
        this._bindEvents();
        this._loadLevel();

        this._resizeObserver = new ResizeObserver(() => this._render());
        this._resizeObserver.observe(this.stage);
    }

    /** Re-read the building (after a parameter change) and redraw. */
    refresh() {
        if (this._disposed) return;
        this.cache.clear();
        // The building may now have fewer storeys than the level being shown
        this.level = clamp(this.level, 0, this.building.floors.length - 1);
        this._fillLevelSelect();
        this._loadLevel();
        this._render();
    }

    _fillLevelSelect() {
        if (!this.levelSelect) return;
        this.levelSelect.innerHTML = this._levelOptionsHtml();
        this.levelSelect.value = String(this.level);
    }

    _levelOptionsHtml() {
        return this.building.floors.map((f, i) =>
            `<option value="${i}">Level ${i}${f.type === 'ROOF' ? ' (roof)' : ''}</option>`).join('');
    }

    setLevel(n) {
        this.level = clamp(n, 0, this.building.floors.length - 1);
        this._loadLevel();
        this._render();
    }

    dispose() {
        if (this._disposed) return;
        this._disposed = true;
        this._stop3D();
        this._resizeObserver?.disconnect();
        this._clear3D();
        this.controls?.dispose();
        if (this.renderer) {
            this.renderer.dispose();
            this.renderer.forceContextLoss?.();
        }
        for (const m of this._mats.values()) m.dispose();
        this._mats.clear();
        this.smoothZoom?.dispose();
        this._geo?.cyl.dispose();
        this._geo?.sphere.dispose();
        this.container.innerHTML = '';
    }

    // ── DOM ────────────────────────────────────────────────────────────────

    _injectStyle() {
        if (document.getElementById('flv-style')) return;
        const style = document.createElement('style');
        style.id = 'flv-style';
        style.textContent = STYLE;
        document.head.appendChild(style);
    }

    _buildDom() {
        const levelOptions = this._levelOptionsHtml();
        const presetButtons = Object.entries(PRESETS).map(([key, p]) =>
            `<button class="flv-btn" data-preset="${key}">${p.label}</button>`).join('');

        this.container.innerHTML = `
        <div class="flv" tabindex="-1">
          <div class="flv-head">
            <div class="flv-title">📐 Floor Layout Viewer</div>
            <button class="flv-btn" data-act="prev" title="Previous level (←)">◀</button>
            <select class="flv-select" data-role="level" aria-label="Level">${levelOptions}</select>
            <button class="flv-btn" data-act="next" title="Next level (→)">▶</button>
            <div class="flv-seg" style="margin-left:10px">
              <button class="flv-btn" data-view="2d">2D plan</button>
              <button class="flv-btn" data-view="3d">3D model</button>
            </div>
            <div style="margin-left:auto"><button class="flv-btn" id="closeFloorModal">✕ Close</button></div>
          </div>
          <div class="flv-body">
            <aside class="flv-side">
              <div class="flv-h">Floor</div>
              <div data-role="info"></div>
              <div class="flv-h">Show</div>
              <div class="flv-presets">${presetButtons}</div>
              <div class="flv-h">Layers</div>
              <div data-role="layers"></div>
              <div class="flv-h">Service runs (indicative)</div>
              <div data-role="quantities"></div>
              <p class="flv-note">2D: drag to pan, scroll to zoom. 3D: drag to orbit, scroll to zoom, right-drag to pan. Hover any item for its name.</p>
              <p class="flv-note">Line styles: solid = cable trays and ducts, dashed = drainage, dotted = sprinkler mains. Service routes are illustrative comb layouts from the service shafts, not coordinated designs.</p>
            </aside>
            <section class="flv-main">
              <div class="flv-tools">
                <button class="flv-btn" data-act="zoomIn">+ Zoom in</button>
                <button class="flv-btn" data-act="zoomOut">− Zoom out</button>
                <button class="flv-btn" data-act="fit">Fit</button>
                <span data-role="3dtools" style="display:none;align-items:center;gap:8px">
                  <label for="flWall">Wall height</label>
                  <input id="flWall" type="range" class="flv-range" data-role="wall" min="0.5" step="0.1">
                  <span data-role="wallval" style="min-width:44px"></span>
                </span>
                <button class="flv-btn warn" data-act="dxf" style="margin-left:auto">⬇ Export DXF</button>
              </div>
              <div class="flv-stage" data-role="stage">
                <div class="flv-tip" data-role="tip"></div>
              </div>
            </section>
          </div>
        </div>`;

        this.stage = this.container.querySelector('[data-role="stage"]');
        this.tip = this.container.querySelector('[data-role="tip"]');
        this.levelSelect = this.container.querySelector('[data-role="level"]');
    }

    _bindEvents() {
        this.container.addEventListener('click', (e) => {
            const t = e.target.closest('[data-act],[data-view],[data-preset],#closeFloorModal');
            if (!t || !this.container.contains(t)) return;
            if (t.id === 'closeFloorModal') return this.onClose();
            if (t.dataset.view) return this._setView(t.dataset.view);
            if (t.dataset.preset) return this._applyPreset(t.dataset.preset);
            switch (t.dataset.act) {
                case 'prev': return this.setLevel(this.level - 1);
                case 'next': return this.setLevel(this.level + 1);
                case 'zoomIn': return this._zoomBy(1.25);
                case 'zoomOut': return this._zoomBy(0.8);
                case 'fit': return this._fit();
                case 'dxf': return this._exportDxf(t);
            }
        });

        this.container.addEventListener('change', (e) => {
            const t = e.target;
            if (t.matches('[data-role="level"]')) return this.setLevel(parseInt(t.value, 10));
            if (t.matches('[data-role="wall"]')) {
                this.wallHeight = parseFloat(t.value);
                this._sceneDirty = true;
                return this._render();
            }
            if (t.matches('[data-layer]')) {
                if (t.checked) this.layers.add(t.dataset.layer);
                else this.layers.delete(t.dataset.layer);
                return this._render();
            }
        });

        this.container.addEventListener('keydown', (e) => {
            // Native controls already use the arrow keys (range, level select); don't step twice
            if (e.target.matches('input[type="range"], select')) return;
            if (e.key === 'ArrowLeft') this.setLevel(this.level - 1);
            if (e.key === 'ArrowRight') this.setLevel(this.level + 1);
        });

        // 2D pan and zoom. The 3D view handles its own input through OrbitControls.
        this.stage.addEventListener('pointerdown', (e) => {
            if (this.view !== '2d') return;
            this._drag = { x: e.clientX, y: e.clientY, px: this.pan.x, py: this.pan.y };
            this.stage.setPointerCapture?.(e.pointerId);
        });
        this.stage.addEventListener('pointermove', (e) => {
            if (!this._drag) return;
            this.pan.x = this._drag.px + (e.clientX - this._drag.x);
            this.pan.y = this._drag.py + (e.clientY - this._drag.y);
            this._scheduleRender2D();
        });
        const endDrag = () => { this._drag = null; };
        this.stage.addEventListener('pointerup', endDrag);
        this.stage.addEventListener('pointercancel', endDrag);
        this.stage.addEventListener('wheel', (e) => {
            if (this.view !== '2d') return;
            e.preventDefault();
            // Firefox reports wheel deltas in lines (deltaMode 1) and pages (2), not pixels
            const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
            this.zoom = clamp(this.zoom * Math.exp(-pixels * 0.0015), 0.3, 25);
            this._scheduleRender2D();
        }, { passive: false });
    }

    // ── Data ───────────────────────────────────────────────────────────────

    _loadLevel() {
        if (!this.cache.has(this.level)) {
            const floor = this.building.floors[this.level];
            const generator = new FloorPlanGenerator(this.building);
            const plan = generator.generateFloorPlan(this.level, {
                includeLayers: ['electrical', 'plumbing', 'mechanical', 'structural', 'fire'],
            });
            this.cache.set(this.level, { floor, plan, ...buildServiceRoutes(plan, floor.height) });
        }
        const data = this.cache.get(this.level);
        this.floor = data.floor;
        this.plan = data.plan;
        this.routes = data.routes;
        this.summary = data.summary;
        this.heights = data.heights;

        if (this.wallHeight == null) this.wallHeight = Math.min(this.heights.ceiling, 3.0);
        this._sceneDirty = true;
        this._frameDirty = true;
        this._renderSidebar();
    }

    _counts() {
        const counts = { architecture: 0, structure: 0, fitout: 0 };
        for (const el of this.plan.elements) {
            const layer = classifyElement(el);
            if (layer && layer in counts) counts[layer]++;
        }
        const out = {};
        for (const key of LAYER_KEYS) {
            out[key] = TRADE_KEYS.includes(key)
                ? `${this.summary[key].runs} runs`
                : String(counts[key]);
        }
        return out;
    }

    // ── Sidebar and controls ───────────────────────────────────────────────

    _renderSidebar() {
        const f = this.floor;
        const { width: W, depth: D } = this.plan.dimensions;
        const typeName = f.type === 'AMENITY'
            ? (FLOOR_TYPE_NAMES[f.amenityType] || cap(f.amenityType))
            : (FLOOR_TYPE_NAMES[f.type] || cap(f.type));

        this.container.querySelector('[data-role="info"]').innerHTML = `
            <div style="font-weight:600">Level ${this.level}</div>
            <div class="flv-note" style="margin:0 0 8px">${escapeText(typeName)}</div>
            <dl class="flv-dl">
              <dt>Elevation</dt><dd>${f.elevation.toFixed(1)} m</dd>
              <dt>Floor height</dt><dd>${f.height.toFixed(2)} m</dd>
              <dt>Plan size</dt><dd>${W.toFixed(1)} × ${D.toFixed(1)} m</dd>
              <dt>Floor area</dt><dd>${Math.round(W * D).toLocaleString()} m²</dd>
              <dt>Ceiling (indicative)</dt><dd>${this.heights.ceiling.toFixed(2)} m</dd>
            </dl>`;

        const counts = this._counts();
        this.container.querySelector('[data-role="layers"]').innerHTML = [...LAYER_KEYS, 'grid'].map(key => `
            <label class="flv-row">
              <input type="checkbox" data-layer="${key}">
              <span class="flv-sw" style="background:${LAYER_UI[key].color}"></span>
              <span>${LAYER_UI[key].label}</span>
              <span class="flv-count">${counts[key] ?? ''}</span>
            </label>`).join('');

        const rows = TRADE_KEYS.map(t => {
            const s = this.summary[t];
            return `<tr><td><span class="flv-sw" style="background:${LAYER_UI[t].color}"></span> ${TRADE_SHORT[t]}</td>
                        <td>${s.runs}</td><td>${s.lengthM.toLocaleString()} m</td></tr>`;
        }).join('');
        this.container.querySelector('[data-role="quantities"]').innerHTML = `
            <table class="flv-table">
              <tr><th>Service</th><th>Runs</th><th>Length</th></tr>
              ${rows}
            </table>
            <p class="flv-note">Ceiling plenum runs at ${this.heights.ceiling.toFixed(2)} m. Electrical trays sit above the ceiling, ductwork above them, and sprinkler mains above the heads.</p>`;
    }

    _syncControls() {
        this.levelSelect.value = String(this.level);
        for (const btn of this.container.querySelectorAll('[data-view]')) {
            btn.classList.toggle('on', btn.dataset.view === this.view);
        }
        for (const [key, p] of Object.entries(PRESETS)) {
            const btn = this.container.querySelector(`[data-preset="${key}"]`);
            const active = p.keys.length === this.layers.size && p.keys.every(k => this.layers.has(k));
            btn.classList.toggle('on', active);
        }
        for (const cb of this.container.querySelectorAll('[data-layer]')) {
            cb.checked = this.layers.has(cb.dataset.layer);
        }
        const wallInput = this.container.querySelector('[data-role="wall"]');
        wallInput.max = String(this.floor.height);
        wallInput.value = String(this.wallHeight);
        this.container.querySelector('[data-role="wallval"]').textContent = `${this.wallHeight.toFixed(1)} m`;
        this.container.querySelector('[data-role="3dtools"]').style.display = this.view === '3d' ? 'inline-flex' : 'none';
    }

    _applyPreset(key) {
        this.layers = new Set(PRESETS[key].keys);
        this._render();
    }

    _setView(view) {
        this.view = view;
        this._render();
    }

    _zoomBy(factor) {
        if (this.view === '2d') {
            this.zoom = clamp(this.zoom * factor, 0.3, 25);
            this._render2D();
        } else if (this.camera) {
            this.smoothZoom?.zoomBy(factor);
        }
    }

    _fit() {
        if (this.view === '2d') {
            this.zoom = 1;
            this.pan = { x: 0, y: 0 };
            this._render2D();
        } else {
            this._frame3D();
        }
    }

    _render() {
        if (this._disposed) return;
        this._syncControls();
        if (this.view === '2d') this._render2D();
        else this._render3D();
    }

    _scheduleRender2D() {
        if (this._pendingRender) return;
        this._pendingRender = true;
        requestAnimationFrame(() => {
            this._pendingRender = false;
            if (!this._disposed && this.view === '2d') this._render2D();
        });
    }

    async _exportDxf(btn) {
        const label = btn.textContent;
        btn.disabled = true;
        btn.textContent = '⏳ Generating…';
        try {
            const res = await fetch('/api/v1/export-dxf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ parameters: this.building.parameters, type: 'floor', level: this.level }),
            });
            if (!res.ok) throw new Error(await res.text());
            const dxf = await res.text();
            const url = URL.createObjectURL(new Blob([dxf], { type: 'application/dxf' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = `floor_plan_level_${this.level}.dxf`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            alert('DXF export failed: ' + err.message);
        } finally {
            btn.textContent = label;
            btn.disabled = false;
        }
    }

    // ── 2D plan ────────────────────────────────────────────────────────────

    _render2D() {
        this._hide3D();
        this._stop3D();
        const stage = this.stage;
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;

        let svg = stage.querySelector('svg');
        if (!svg) {
            svg = svgEl('svg');
            stage.insertBefore(svg, this.tip);
        }
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.replaceChildren();

        const { width: W, depth: D } = this.plan.dimensions;
        const margin = 110;
        const fit = Math.max(0.5, Math.min((w - 2 * margin) / W, (h - 2 * margin) / D));
        const s = fit * this.zoom;
        const ox = w / 2 + this.pan.x;
        const oy = h / 2 + this.pan.y;
        const X = (x) => ox + x * s;
        const Y = (y) => oy + y * s;
        const on = (k) => this.layers.has(k);
        const add = (n) => svg.appendChild(n);

        // Floor plate
        add(svgEl('rect', { x: X(-W / 2), y: Y(-D / 2), width: W * s, height: D * s, fill: '#ffffff' }));
        add(svgText(12, 20, 'Plan view · drag to pan · scroll to zoom', { 'font-size': 11, fill: '#6b7280' }));

        if (on('grid')) this._draw2DGrid(add, X, Y, W, D, s);

        // Architecture, structure and fit-out
        for (const el of this.plan.elements) {
            const layer = classifyElement(el);
            if (!layer || TRADE_KEYS.includes(layer) || !on(layer)) continue;
            this._draw2DElement(add, el, layer, X, Y, s);
        }

        // Service runs (mains, branches and feeders; risers and drops are vertical)
        for (const r of this.routes) {
            if (!on(r.trade) || r.kind === 'riser' || r.kind === 'drop') continue;
            const pts = r.points.map(p => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
            const main = r.kind === 'main' || r.kind === 'feeder';
            const w0 = TRADE_MAIN_WIDTH[r.trade];
            const attrs = {
                points: pts,
                fill: 'none',
                stroke: LAYER_UI[r.trade].color,
                'stroke-width': main ? w0 : w0 * 0.5,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
            };
            if (TRADE_DASH[r.trade]) attrs['stroke-dasharray'] = TRADE_DASH[r.trade];
            add(svgEl('polyline', attrs, r.label));
        }

        // Trade fixtures on top of the runs
        for (const el of this.plan.elements) {
            const layer = classifyElement(el);
            if (!layer || !TRADE_KEYS.includes(layer) || !on(layer)) continue;
            this._draw2DFixture(add, el, X, Y, s);
        }

        // Scale bar
        const lens = [5, 10, 20, 50, 100];
        const L = lens.find(l => l * s >= 70) || lens[lens.length - 1];
        const sx = 24;
        const sy = h - 24;
        add(svgEl('line', { x1: sx, y1: sy, x2: sx + L * s, y2: sy, stroke: '#111827', 'stroke-width': 2 }));
        add(svgEl('line', { x1: sx, y1: sy - 5, x2: sx, y2: sy + 5, stroke: '#111827', 'stroke-width': 2 }));
        add(svgEl('line', { x1: sx + L * s, y1: sy - 5, x2: sx + L * s, y2: sy + 5, stroke: '#111827', 'stroke-width': 2 }));
        add(svgText(sx + (L * s) / 2, sy - 8, `${L} m`, { 'text-anchor': 'middle', 'font-size': 12, fill: '#111827' }));
    }

    _draw2DGrid(add, X, Y, W, D, s) {
        const { xLines, yLines } = this.plan.grid;
        const top = Y(-D / 2) - 26;
        const bottom = Y(D / 2) + 26;
        const left = X(-W / 2) - 26;
        const right = X(W / 2) + 26;
        const stepX = xLines.length > 1 ? xLines[1] - xLines[0] : W;
        const stepY = yLines.length > 1 ? yLines[1] - yLines[0] : D;
        const bubble = (cx, cy, text) => {
            add(svgEl('circle', { cx, cy, r: 10, fill: '#ffffff', stroke: '#64748b', 'stroke-width': 1 }));
            add(svgText(cx, cy + 4, text, { 'text-anchor': 'middle', 'font-size': 11, fill: '#334155' }));
        };

        xLines.forEach((x, i) => {
            add(svgEl('line', { x1: X(x), y1: top, x2: X(x), y2: bottom, stroke: '#cbd5e1', 'stroke-width': 1, 'stroke-dasharray': '8 4' }));
            if (stepX * s >= 22) bubble(X(x), top - 12, String(i + 1));
        });
        yLines.forEach((y, i) => {
            add(svgEl('line', { x1: left, y1: Y(y), x2: right, y2: Y(y), stroke: '#cbd5e1', 'stroke-width': 1, 'stroke-dasharray': '8 4' }));
            if (stepY * s >= 22) bubble(left - 12, Y(y), gridLabel(i));
        });

        // Overall dimensions
        const dimY = Y(-D / 2) - 60;
        const dim = { stroke: '#475569', 'stroke-width': 1 };
        add(svgEl('line', { x1: X(-W / 2), y1: dimY, x2: X(W / 2), y2: dimY, ...dim }));
        add(svgEl('line', { x1: X(-W / 2), y1: dimY - 5, x2: X(-W / 2), y2: dimY + 5, ...dim }));
        add(svgEl('line', { x1: X(W / 2), y1: dimY - 5, x2: X(W / 2), y2: dimY + 5, ...dim }));
        add(svgText((X(-W / 2) + X(W / 2)) / 2, dimY - 6, `${W.toFixed(1)} m`, { 'text-anchor': 'middle', 'font-size': 12, fill: '#334155' }));

        const dimX = X(-W / 2) - 60;
        add(svgEl('line', { x1: dimX, y1: Y(-D / 2), x2: dimX, y2: Y(D / 2), ...dim }));
        add(svgEl('line', { x1: dimX - 5, y1: Y(-D / 2), x2: dimX + 5, y2: Y(-D / 2), ...dim }));
        add(svgEl('line', { x1: dimX - 5, y1: Y(D / 2), x2: dimX + 5, y2: Y(D / 2), ...dim }));
        const tx = dimX - 6;
        const ty = (Y(-D / 2) + Y(D / 2)) / 2;
        add(svgText(tx, ty, `${D.toFixed(1)} m`, { 'text-anchor': 'middle', 'font-size': 12, fill: '#334155', transform: `rotate(-90 ${tx} ${ty})` }));
    }

    _draw2DElement(add, el, layer, X, Y, s) {
        const color = LAYER_UI[layer].color;
        const title = elementLabel(el);

        if (el.points && el.points.length > 1) {
            const pts = el.points.map(p => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
            let style;
            if (el.type === 'WALL') style = wallStyle(el);
            else if (el.type === 'BEAM') style = { stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '6 3' };
            else style = { stroke: color, 'stroke-width': 2 };
            add(svgEl('polyline', { points: pts, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...style }, title));
            return;
        }

        const cx = X(el.x);
        const cy = Y(el.y);
        if (el.type === 'SHAFT') {
            const px = Math.max(6, (el.size ?? 1.2) * s);
            add(svgEl('rect', { x: cx - px / 2, y: cy - px / 2, width: px, height: px, fill: shaftColor(el.purpose), 'fill-opacity': 0.55, stroke: '#1f2937', 'stroke-width': 1 }, title));
            return;
        }
        if (el.type === 'COLUMN') {
            const px = Math.max(4, (el.size ?? 0.6) * s);
            add(svgEl('rect', { x: cx - px / 2, y: cy - px / 2, width: px, height: px, fill: '#334155' }, title));
            return;
        }
        // Doors, shop fronts and amenity fit-out
        const wPx = Math.max(4, (el.size ?? el.width ?? 1) * s);
        const hPx = Math.max(3, (el.size ?? 0.4) * s);
        add(svgEl('rect', { x: cx - wPx / 2, y: cy - hPx / 2, width: wPx, height: hPx, fill: color, 'fill-opacity': 0.5, stroke: color, 'stroke-width': 1 }, title));
    }

    _draw2DFixture(add, el, X, Y, s) {
        const cx = X(el.x);
        const cy = Y(el.y);
        const title = elementLabel(el);
        const circle = (r, fill, stroke) => add(svgEl('circle', { cx, cy, r, fill, stroke, 'stroke-width': 0.8 }, title));
        const square = (px, fill, stroke) => add(svgEl('rect', { x: cx - px / 2, y: cy - px / 2, width: px, height: px, fill, stroke, 'stroke-width': 0.8 }, title));

        switch (el.type) {
            case 'LIGHT': return circle(2.5, '#fde68a', '#b45309');
            case 'SWITCHBOARD': return square(12, '#f59e0b', '#92400e');
            case 'FLOOR_WASTE': return circle(3, '#3b82f6', '#1e3a8a');
            case 'RISER': return circle(5, '#1e3a8a', '#ffffff');
            case 'DIFFUSER': return square(Math.max(5, 0.6 * s), '#10b981', '#065f46');
            case 'SPRINKLER': return circle(2.5, '#ef4444', '#7f1d1d');
        }
    }

    // ── 3D model ───────────────────────────────────────────────────────────

    _initThree() {
        if (this.renderer) return;
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setClearColor(0xf8fafc, 1);
        const canvas = this.renderer.domElement;
        canvas.style.cursor = 'grab';
        this.stage.insertBefore(canvas, this.tip);

        this.scene = new THREE.Scene();
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
        this.scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.0));
        const sun = new THREE.DirectionalLight(0xffffff, 0.9);
        sun.position.set(60, 120, 80);
        this.scene.add(sun);

        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.enableDamping = true;
        this.controls.screenSpacePanning = true;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
        // Orthographic zoom must stay above zero: at 0 the projection collapses and the model disappears
        this.controls.minZoom = ZOOM_MIN_3D;
        this.controls.maxZoom = ZOOM_MAX_3D;
        this.smoothZoom = new SmoothZoom(this.camera, this.controls, canvas);

        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this._geo = {
            cyl: new THREE.CylinderGeometry(1, 1, 1, 10, 1),
            sphere: new THREE.SphereGeometry(1, 10, 8),
        };

        this.groups = {};
        for (const key of LAYER_KEYS) {
            const g = new THREE.Group();
            g.name = key;
            this.scene.add(g);
            this.groups[key] = g;
        }

        canvas.addEventListener('pointermove', (e) => this._hover3D(e));
        canvas.addEventListener('pointerleave', () => this.tip.style.display = 'none');
    }

    _mat(color, extra = {}) {
        const key = `${color}|${JSON.stringify(extra)}`;
        if (!this._mats.has(key)) {
            this._mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...extra }));
        }
        return this._mats.get(key);
    }

    _box(w, h, d) {
        const g = new THREE.BoxGeometry(w, h, d);
        this._geoms.push(g);
        return g;
    }

    /** Place a mesh in world space: plan (x, y) maps to world (x, z), height maps to world y. */
    _mesh(geo, mat, x, height, y, label, key) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, height, y);
        m.userData.label = label;
        this.groups[key].add(m);
        return m;
    }

    /** A straight run from plan point a to b (each has x, y and z = height). */
    _tube(group, a, b, radius, mat, label) {
        const A = new THREE.Vector3(a.x, a.z, a.y);
        const B = new THREE.Vector3(b.x, b.z, b.y);
        const dir = B.clone().sub(A);
        const len = dir.length();
        if (len < 1e-6) return;
        const m = new THREE.Mesh(this._geo.cyl, mat);
        m.scale.set(radius, len, radius);
        m.position.copy(A).addScaledVector(dir, 0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        m.userData.label = label;
        group.add(m);
    }

    _clear3D() {
        if (!this.groups) return;
        for (const g of Object.values(this.groups)) g.clear();
        for (const g of this._geoms) g.dispose();
        this._geoms = [];
    }

    _build3D() {
        this._clear3D();
        const { width: W, depth: D } = this.plan.dimensions;
        const h = this.floor.height;
        const ceiling = this.heights.ceiling;
        const wallH = this.wallHeight;
        const pal = { architecture: '#94a3b8', structure: '#334155', fitout: '#a855f7' };

        // Slab
        this._mesh(this._box(W, 0.25, D), this._mat('#e5e7eb'), 0, -0.125, 0, 'Floor slab', 'architecture');

        for (const el of this.plan.elements) {
            const layer = classifyElement(el);
            if (!layer || TRADE_KEYS.includes(layer)) continue;
            const label = elementLabel(el);

            if (el.points && el.points.length > 1) {
                for (let i = 1; i < el.points.length; i++) {
                    const a = el.points[i - 1];
                    const b = el.points[i];
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const len = Math.hypot(dx, dy);
                    if (len < 0.01) continue;
                    const cx = (a.x + b.x) / 2;
                    const cy = (a.y + b.y) / 2;
                    if (el.type === 'WALL') {
                        const exterior = el.layer === 'EXTERIOR';
                        // Exterior envelope translucent so the floor inside stays visible; partitions solid and darker for contrast
                        const mat = exterior
                            ? this._mat('#bfdbfe', { transparent: true, opacity: 0.35, depthWrite: false })
                            : this._mat('#9ca3af');
                        const m = this._mesh(this._box(len, wallH, el.thickness ?? 0.2), mat, cx, wallH / 2, cy, label, 'architecture');
                        m.rotation.y = -Math.atan2(dy, dx);
                    } else if (el.type === 'BEAM') {
                        const m = this._mesh(this._box(len, 0.6, 0.3), this._mat(pal.structure), cx, h - 0.3, cy, 'Beam', 'structure');
                        m.rotation.y = -Math.atan2(dy, dx);
                    } else {
                        const r = layer === 'architecture' ? 0.08 : 0.12;
                        const y = layer === 'architecture' ? 0.05 : 0.1;
                        this._tube(this.groups[layer], { x: a.x, y: a.y, z: y }, { x: b.x, y: b.y, z: y }, r, this._mat(pal[layer]), label);
                    }
                }
                continue;
            }

            if (el.type === 'SHAFT') {
                const size = el.size ?? 1.2;
                this._mesh(this._box(size, h, size), this._mat(shaftColor(el.purpose), { transparent: true, opacity: 0.35, depthWrite: false }), el.x, h / 2, el.y, label, 'architecture');
            } else if (el.type === 'COLUMN') {
                const size = el.size ?? 0.6;
                this._mesh(this._box(size, h, size), this._mat(pal.structure), el.x, h / 2, el.y, 'Column', 'structure');
            } else {
                // Doors, shop fronts and amenity fit-out as simple blocks
                const w = el.size ?? el.width ?? 1;
                const d = el.size ?? 0.4;
                const ht = layer === 'architecture' ? 2.1 : 1.0;
                this._mesh(this._box(w, ht, d), this._mat(pal[layer] || pal.architecture), el.x, ht / 2, el.y, label, layer);
            }
        }

        // Service runs
        for (const r of this.routes) {
            const group = this.groups[r.trade];
            const mat = this._mat(LAYER_UI[r.trade].color);
            const radius = Math.max(r.radius, 0.08);
            for (let i = 1; i < r.points.length; i++) {
                this._tube(group, r.points[i - 1], r.points[i], radius, mat, r.label);
            }
            for (let i = 1; i < r.points.length - 1; i++) {
                const p = r.points[i];
                const joint = new THREE.Mesh(this._geo.sphere, mat);
                joint.scale.setScalar(radius);
                joint.position.set(p.x, p.z, p.y);
                joint.userData.label = r.label;
                group.add(joint);
            }
        }

        // Trade fixtures
        for (const el of this.plan.elements) {
            switch (el.type) {
                case 'LIGHT':
                    this._mesh(this._box(0.6, 0.06, 0.6), this._mat('#fbbf24', { emissive: 0x78350f, emissiveIntensity: 0.5 }), el.x, ceiling, el.y, 'Light fitting', 'electrical');
                    break;
                case 'SWITCHBOARD':
                    this._mesh(this._box(1.2, 2.2, 0.6), this._mat('#b45309'), el.x, 1.1, el.y, 'Switchboard', 'electrical');
                    break;
                case 'FLOOR_WASTE':
                    this._mesh(this._box(0.25, 0.04, 0.25), this._mat('#1d4ed8'), el.x, 0.02, el.y, 'Floor waste', 'plumbing');
                    break;
                case 'DIFFUSER': {
                    const size = el.size ?? 0.6;
                    this._mesh(this._box(size, 0.08, size), this._mat('#059669'), el.x, ceiling, el.y, 'Air diffuser', 'mechanical');
                    break;
                }
                case 'SPRINKLER': {
                    const sphere = new THREE.Mesh(this._geo.sphere, this._mat('#dc2626'));
                    sphere.scale.setScalar(0.08);
                    sphere.position.set(el.x, ceiling, el.y);
                    sphere.userData.label = 'Sprinkler head';
                    this.groups.fire.add(sphere);
                    break;
                }
            }
        }
    }

    _applyVisibility3D() {
        for (const key of LAYER_KEYS) {
            if (this.groups[key]) this.groups[key].visible = this.layers.has(key);
        }
    }

    _frame3D() {
        if (!this.camera) return;
        const { width: W, depth: D } = this.plan.dimensions;
        // 0.71 ≈ 1/√2: half the diagonal of a square plate, so corners stay in view
        this._half = Math.max(W, D) * 0.71;
        const target = new THREE.Vector3(0, this.floor.height * 0.3, 0);
        this.controls.target.copy(target);
        this.camera.position.copy(target).add(new THREE.Vector3(1, 0.85, 1).normalize().multiplyScalar(400));
        this.camera.zoom = 1;
        this.controls.update();
        this._resize3D();
    }

    _resize3D() {
        const w = this.stage.clientWidth;
        const h = this.stage.clientHeight;
        if (!w || !h || !this.renderer) return;
        this.renderer.setSize(w, h, false);
        const aspect = w / h;
        const half = this._half || 30;
        this.camera.left = -half * aspect;
        this.camera.right = half * aspect;
        this.camera.top = half;
        this.camera.bottom = -half;
        this.camera.updateProjectionMatrix();
    }

    _render3D() {
        this._initThree();
        this.stage.querySelector('svg')?.remove();
        this.renderer.domElement.style.display = '';
        if (this._sceneDirty) {
            this._build3D();
            this._sceneDirty = false;
        }
        if (this._frameDirty) {
            this._frame3D();
            this._frameDirty = false;
        }
        this._applyVisibility3D();
        this._resize3D();
        this._start3D();
    }

    _hide3D() {
        if (this.renderer) this.renderer.domElement.style.display = 'none';
        this.tip.style.display = 'none';
    }

    _start3D() {
        if (this._raf) return;
        const loop = () => {
            this._raf = requestAnimationFrame(loop);
            this.controls.update();
            this.smoothZoom?.update();
            this.renderer.render(this.scene, this.camera);
        };
        loop();
    }

    _stop3D() {
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
    }

    _isShown(obj) {
        for (let o = obj; o; o = o.parent) {
            if (!o.visible) return false;
        }
        return true;
    }

    _hover3D(e) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hit = this.raycaster.intersectObjects(this.scene.children, true)
            .find(h => h.object.userData.label && this._isShown(h.object));
        if (!hit) {
            this.tip.style.display = 'none';
            return;
        }
        const stageRect = this.stage.getBoundingClientRect();
        this.tip.textContent = hit.object.userData.label;
        this.tip.style.left = `${e.clientX - stageRect.left + 12}px`;
        this.tip.style.top = `${e.clientY - stageRect.top + 12}px`;
        this.tip.style.display = 'block';
    }
}
