/**
 * TPT Building Designer - Smooth Zoom
 *
 * OrbitControls applies each mouse-wheel notch instantly, which feels like jumping
 * between "very close" and "very far". SmoothZoom takes the wheel input, accumulates it
 * as a target, and eases the camera towards that target over several frames.
 *
 * Works with a PerspectiveCamera (moves the camera along its view direction) and an
 * OrthographicCamera (changes camera.zoom). Zoom is handled in log space, so each wheel
 * step is the same proportional change at any distance.
 *
 * Usage: create once after the OrbitControls, call update() every frame after
 * controls.update(), and call dispose() when finished.
 */

export class SmoothZoom {
    /**
     * @param {THREE.Camera} camera
     * @param {OrbitControls} controls - its minDistance/maxDistance (or minZoom/maxZoom) bound the zoom
     * @param {HTMLElement} element - element that receives the wheel events (the renderer canvas)
     * @param {object} options - speed: zoom per wheel pixel in log units; ease: 0-1 per frame
     */
    constructor(camera, controls, element, { speed = 0.0007, ease = 0.18 } = {}) {
        this.camera = camera;
        this.controls = controls;
        this.element = element;
        this.speed = speed;
        this.ease = ease;
        this._target = null;   // wanted zoom, in log units
        this._applied = null;  // zoom last applied by update(), in log units

        // Wheel zoom is handled here, so turn off OrbitControls' own (instant) wheel zoom
        this.controls.enableZoom = false;
        this._onWheel = (e) => {
            e.preventDefault();
            // Firefox reports wheel deltas in lines (deltaMode 1) and pages (2), not pixels
            const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
            this.wheel(pixels);
        };
        this.element.addEventListener('wheel', this._onWheel, { passive: false });
    }

    get _ortho() {
        return this.camera.isOrthographicCamera;
    }

    /** Current zoom, in log units: log(zoom) for orthographic, log(distance) for perspective. */
    _current() {
        if (this._ortho) return Math.log(this.camera.zoom);
        return Math.log(Math.max(this.camera.position.distanceTo(this.controls.target), 1e-6));
    }

    _bounds() {
        if (this._ortho) {
            return [Math.log(Math.max(this.controls.minZoom, 1e-3)), Math.log(Math.min(this.controls.maxZoom, 1000))];
        }
        return [Math.log(Math.max(this.controls.minDistance, 1e-3)), Math.log(Math.min(this.controls.maxDistance, 1e6))];
    }

    /** Mouse wheel: positive deltaY zooms out, negative zooms in. */
    wheel(deltaY) {
        const d = Math.max(-250, Math.min(250, deltaY));
        // Zooming out: distance grows (perspective) or zoom shrinks (orthographic)
        const sign = this._ortho ? -1 : 1;
        this._target = (this._target ?? this._current()) + sign * d * this.speed;
    }

    /** Button zoom: factor > 1 zooms in, factor < 1 zooms out. */
    zoomBy(factor) {
        const sign = this._ortho ? 1 : -1;
        this._target = (this._target ?? this._current()) + sign * Math.log(factor);
    }

    /** Call once per frame, after controls.update(). */
    update() {
        const cur = this._current();
        // Zoom changed somewhere else (view presets, Fit, panning): follow it rather than snap back
        if (this._applied === null || Math.abs(cur - this._applied) > 1e-4) {
            this._target = cur;
        }
        const [lo, hi] = this._bounds();
        this._target = Math.min(hi, Math.max(lo, this._target));
        if (Math.abs(this._target - cur) < 1e-5) {
            this._applied = cur;
            return;
        }

        const next = cur + (this._target - cur) * this.ease;
        if (this._ortho) {
            this.camera.zoom = Math.exp(next);
            this.camera.updateProjectionMatrix();
        } else {
            const dir = this.camera.position.clone().sub(this.controls.target).normalize();
            this.camera.position.copy(this.controls.target).addScaledVector(dir, Math.exp(next));
        }
        this._applied = next;
    }

    dispose() {
        this.element.removeEventListener('wheel', this._onWheel);
    }
}
