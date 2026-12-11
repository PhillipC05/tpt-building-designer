/**
 * TPT Building Designer - Floor Service Routes
 *
 * Turns the elements of one floor plan into indicative 3D service runs
 * (electrical cable trays, drainage, ductwork and sprinkler mains) so the
 * Floor Layout Viewer can show where the services go.
 *
 * Pure data: no DOM and no Three.js. The routing is a simple comb layout
 * (a main run from the service shaft, branches to each fixture). It is
 * illustrative, not a coordinated services design.
 *
 * Coordinates: plan x/y in metres (origin at the core centre); z is height
 * above the floor finish in metres.
 */

export const LAYER_DEFS = {
    architecture: { label: 'Architecture (walls, shafts, doors)', color: '#64748b' },
    structure:    { label: 'Structure (columns, beams)',          color: '#334155' },
    fitout:       { label: 'Fit-out & amenities',                 color: '#a855f7' },
    electrical:   { label: 'Electrical (cable trays, lights)',    color: '#f59e0b' },
    plumbing:     { label: 'Plumbing (drains, risers)',           color: '#3b82f6' },
    mechanical:   { label: 'Mechanical (ducts, diffusers)',       color: '#10b981' },
    fire:         { label: 'Fire (sprinkler mains)',              color: '#ef4444' },
};

export const TRADE_KEYS = ['electrical', 'plumbing', 'mechanical', 'fire'];

// Pipe / duct / tray radius in metres, used for both the 3D tubes and the 2D stroke weight.
const RADIUS = { electrical: 0.1, plumbing: 0.08, mechanical: 0.25, fire: 0.06 };
const BRANCH_FACTOR = 0.6;
const MIN_RUN = 0.05;

const ARCHITECTURE_TYPES = new Set(['WALL', 'SHAFT', 'DOOR', 'VAULT_DOOR', 'SHOP_FRONT']);
const STRUCTURE_TYPES = new Set(['COLUMN', 'BEAM']);
const IGNORED_TYPES = new Set(['WINDOW', 'EXTERIOR_WALL', 'SECTION', 'ELEVATION', 'SLAB']);
const TRADE_BY_TYPE = {
    LIGHT: 'electrical',
    SWITCHBOARD: 'electrical',
    FLOOR_WASTE: 'plumbing',
    RISER: 'plumbing',
    DIFFUSER: 'mechanical',
    SPRINKLER: 'fire',
};

const TRADE_NAMES = {
    electrical: 'Electrical cable tray',
    plumbing: 'Drainage',
    mechanical: 'Ductwork',
    fire: 'Sprinkler main',
};

const KIND_NAMES = {
    main: 'main run',
    branch: 'branch',
    feeder: 'feeder',
    riser: 'vertical riser',
    drop: 'drop',
};

/**
 * Heights (m above floor finish) for each service, measured from the
 * floor finish up to the floor above. Ceiling is taken as 1.2 m below the slab.
 */
export function serviceHeights(floorHeight) {
    const h = floorHeight;
    const ceiling = Math.max(h - 1.2, 0.5);
    return {
        ceiling,
        drainage: 0.25,
        electrical: ceiling + 0.45,
        mechanical: ceiling + 0.85,
        fire: ceiling + 0.15,
        top: h,
    };
}

/** Which layer a plan element belongs to, or null if it is not drawn. */
export function classifyElement(el) {
    if (IGNORED_TYPES.has(el.type)) return null;
    if (ARCHITECTURE_TYPES.has(el.type)) return 'architecture';
    if (STRUCTURE_TYPES.has(el.type)) return 'structure';
    if (TRADE_BY_TYPE[el.type]) return TRADE_BY_TYPE[el.type];
    return 'fitout';
}

function len3(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Build the service runs for one floor.
 *
 * @param {object} plan - output of FloorPlanGenerator.generateFloorPlan(level, { includeLayers })
 *                        with the electrical, plumbing, mechanical and fire layers included
 * @param {number} floorHeight - floor-to-floor height in metres
 * @returns {{ routes: object[], summary: object, heights: object }}
 */
export function buildServiceRoutes(plan, floorHeight) {
    const z = serviceHeights(floorHeight);
    const els = plan.elements || [];
    const ofType = (type) => els.filter(e => e.type === type);
    const shaft = (purpose) => ofType('SHAFT').find(s => s.purpose === purpose) || null;
    const routes = [];

    const add = (trade, kind, points) => {
        if (points.length < 2) return;
        let length = 0;
        for (let i = 1; i < points.length; i++) length += len3(points[i - 1], points[i]);
        if (length < MIN_RUN) return;
        const radius = kind === 'branch' || kind === 'drop' ? RADIUS[trade] * BRANCH_FACTOR : RADIUS[trade];
        const rounded = Math.round(length * 10) / 10;
        routes.push({
            trade,
            kind,
            radius,
            length: rounded,
            points,
            label: `${TRADE_NAMES[trade]}, ${KIND_NAMES[kind]}: ${rounded} m`,
        });
    };

    const vertical = (trade, x, y) => add(trade, 'riser', [
        { x, y, z: 0 },
        { x, y, z: z.top },
    ]);

    // Comb layout: a trunk along the source's y line reaching every target's x,
    // then a branch from the trunk to each target.
    const comb = (trade, source, targets, height) => {
        if (!targets.length) return;
        const sy = source.y;
        let minX = source.x, maxX = source.x;
        for (const t of targets) {
            if (t.x < minX) minX = t.x;
            if (t.x > maxX) maxX = t.x;
        }
        add(trade, 'main', [{ x: source.x, y: sy, z: height }, { x: minX, y: sy, z: height }]);
        add(trade, 'main', [{ x: source.x, y: sy, z: height }, { x: maxX, y: sy, z: height }]);
        for (const t of targets) {
            add(trade, 'branch', [{ x: t.x, y: sy, z: height }, { x: t.x, y: t.y, z: height }]);
        }
    };

    // Drop from a service run down to a ceiling-mounted fixture.
    const drops = (trade, targets, fromHeight) => {
        for (const t of targets) {
            add(trade, 'drop', [
                { x: t.x, y: t.y, z: fromHeight },
                { x: t.x, y: t.y, z: z.ceiling },
            ]);
        }
    };

    const coreSource = { x: 0, y: 0 };

    // Electrical: switchboard feeds the electrical shaft, tray comb to every light.
    const elecShaft = shaft('ELECTRICAL');
    const elecSource = elecShaft || coreSource;
    const switchboard = ofType('SWITCHBOARD')[0];
    if (switchboard && elecShaft) {
        add('electrical', 'feeder', [
            { x: switchboard.x, y: switchboard.y, z: z.electrical },
            { x: elecShaft.x, y: switchboard.y, z: z.electrical },
            { x: elecShaft.x, y: elecShaft.y, z: z.electrical },
        ]);
    }
    if (elecShaft) vertical('electrical', elecShaft.x, elecShaft.y);
    const lights = ofType('LIGHT');
    comb('electrical', elecSource, lights, z.electrical);
    drops('electrical', lights, z.electrical);

    // Plumbing: drainage comb from the plumbing shaft to every floor waste, plus risers.
    const plumbShaft = shaft('PLUMBING');
    const plumbSource = plumbShaft || coreSource;
    const wastes = ofType('FLOOR_WASTE');
    comb('plumbing', plumbSource, wastes, z.drainage);
    if (plumbShaft) vertical('plumbing', plumbShaft.x, plumbShaft.y);
    for (const r of ofType('RISER')) vertical('plumbing', r.x, r.y);

    // Mechanical: duct comb from the mechanical shaft to every diffuser, drops to ceiling.
    const mechShaft = shaft('MECHANICAL');
    const mechSource = mechShaft || coreSource;
    const diffusers = ofType('DIFFUSER');
    comb('mechanical', mechSource, diffusers, z.mechanical);
    drops('mechanical', diffusers, z.mechanical);
    if (mechShaft) vertical('mechanical', mechShaft.x, mechShaft.y);

    // Fire: sprinkler main from the core, drops to each head at ceiling level.
    const sprinklers = ofType('SPRINKLER');
    comb('fire', coreSource, sprinklers, z.fire);
    drops('fire', sprinklers, z.fire);

    // Summary per trade (mains and branches only, drops and risers counted separately).
    const summary = {};
    for (const trade of TRADE_KEYS) {
        const own = routes.filter(r => r.trade === trade);
        const runs = own.filter(r => r.kind === 'main' || r.kind === 'branch' || r.kind === 'feeder');
        summary[trade] = {
            runs: runs.length,
            lengthM: Math.round(runs.reduce((s, r) => s + r.length, 0) * 10) / 10,
            drops: own.filter(r => r.kind === 'drop').length,
            risers: own.filter(r => r.kind === 'riser').length,
        };
    }

    return { routes, summary, heights: z };
}
