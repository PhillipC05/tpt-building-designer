/**
 * Construction Sequence Animator
 * Drives the ThreeDViewer with a timeline-based construction sequence.
 * Floors progress through states: NOT_STARTED → IN_PROGRESS → COMPLETE.
 * Facade installation lags structure by a configurable number of floors.
 */

import * as THREE from 'three';

export default class ConstructionSequenceAnimator {
  static STATES = { NOT_STARTED: 0, IN_PROGRESS: 1, COMPLETE: 2 };

  constructor(buildingModel) {
    this.building = buildingModel;
    this.viewer = null; // set via attach()
    this._timeline = null;
    this._currentWeek = 0;
    this._playing = false;
    this._intervalId = null;
    this._playbackSpeedMs = 120; // ms per week when playing
    this._facadeLagFloors = 8;

    // Animator materials (clones of viewer materials, tinted differently)
    this._animMaterials = null;
  }

  // ─── Attach to ThreeDViewer ───────────────────────────────────────────────

  attach(threeDViewer) {
    this.viewer = threeDViewer;
    this._animMaterials = this._buildAnimMaterials();
  }

  _buildAnimMaterials() {
    return {
      complete: {
        concrete: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 }),
        glass:    new THREE.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.6 }),
        core:     new THREE.MeshStandardMaterial({ color: 0x555555 })
      },
      inProgress: {
        concrete: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6, emissive: 0x7c3a00, emissiveIntensity: 0.15 }),
        glass:    new THREE.MeshStandardMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.4 }),
        core:     new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x5a2100, emissiveIntensity: 0.1 })
      },
      notStarted: {
        concrete: new THREE.MeshStandardMaterial({ color: 0xcccccc, transparent: true, opacity: 0.15, wireframe: false }),
        glass:    new THREE.MeshStandardMaterial({ color: 0xddeeff, transparent: true, opacity: 0.08 }),
        core:     new THREE.MeshStandardMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.12 })
      }
    };
  }

  // ─── Timeline generation ──────────────────────────────────────────────────

  generateTimeline() {
    const floors = this.building.floors;
    const storeys = this.building.parameters.storeys;

    // Programme rates
    const weeksPerStructureFloor = 1.0; // 1 floor/week typical
    const facadeLag = this._facadeLagFloors;

    const totalWeeks = Math.ceil(storeys * weeksPerStructureFloor) + facadeLag + 4;

    const timeline = [];

    for (let week = 0; week <= totalWeeks; week++) {
      const structureFloor = Math.floor(week / weeksPerStructureFloor); // highest structural floor complete
      const facadeFloor = Math.max(0, structureFloor - facadeLag);     // highest facade floor complete

      const floorStates = floors.map((floor, idx) => {
        const level = floor.level;
        let structureState, facadeState;

        if (level <= structureFloor) {
          structureState = ConstructionSequenceAnimator.STATES.COMPLETE;
        } else if (level === structureFloor + 1) {
          structureState = ConstructionSequenceAnimator.STATES.IN_PROGRESS;
        } else {
          structureState = ConstructionSequenceAnimator.STATES.NOT_STARTED;
        }

        if (level <= facadeFloor) {
          facadeState = ConstructionSequenceAnimator.STATES.COMPLETE;
        } else if (level <= structureFloor) {
          facadeState = ConstructionSequenceAnimator.STATES.IN_PROGRESS;
        } else {
          facadeState = ConstructionSequenceAnimator.STATES.NOT_STARTED;
        }

        return { floorIndex: idx, level, structureState, facadeState };
      });

      timeline.push({ week, structureFloor, facadeFloor, floorStates });
    }

    this._timeline = timeline;
    this._currentWeek = 0;
    return timeline;
  }

  get totalWeeks() {
    return this._timeline ? this._timeline.length - 1 : 0;
  }

  get currentWeek() {
    return this._currentWeek;
  }

  // ─── Playback control ─────────────────────────────────────────────────────

  setWeek(week) {
    if (!this._timeline) this.generateTimeline();
    this._currentWeek = Math.max(0, Math.min(week, this.totalWeeks));
    this._applyWeek(this._currentWeek);
    return this._currentWeek;
  }

  play() {
    if (this._playing) return;
    if (!this._timeline) this.generateTimeline();
    if (this._currentWeek >= this.totalWeeks) this._currentWeek = 0;
    this._playing = true;
    this._intervalId = setInterval(() => {
      if (this._currentWeek >= this.totalWeeks) {
        this.pause();
        return;
      }
      this._currentWeek++;
      this._applyWeek(this._currentWeek);
      if (this._onTick) this._onTick(this._currentWeek, this.totalWeeks);
    }, this._playbackSpeedMs);
  }

  pause() {
    this._playing = false;
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  }

  reset() {
    this.pause();
    this._currentWeek = 0;
    this._applyWeek(0);
    if (this._onTick) this._onTick(0, this.totalWeeks);
  }

  setPlaybackSpeed(ms) {
    this._playbackSpeedMs = ms;
    if (this._playing) {
      this.pause();
      this.play();
    }
  }

  onTick(callback) {
    this._onTick = callback;
  }

  restoreNormal() {
    // Restore all floor groups to their original materials
    if (!this.viewer) return;
    this.viewer.floorGroups.forEach(group => {
      group.visible = true;
      group.traverse(obj => {
        if (!obj.isMesh) return;
        if (obj.userData._origMaterial) {
          obj.material = obj.userData._origMaterial;
          delete obj.userData._origMaterial;
        }
      });
    });
  }

  // ─── Apply a week to the 3D scene ─────────────────────────────────────────

  _applyWeek(week) {
    if (!this.viewer || !this._timeline) return;
    const frame = this._timeline[week];
    if (!frame) return;

    frame.floorStates.forEach(({ floorIndex, structureState, facadeState }) => {
      const group = this.viewer.floorGroups[floorIndex];
      if (!group) return;

      group.visible = structureState !== ConstructionSequenceAnimator.STATES.NOT_STARTED || floorIndex === 0;

      group.traverse(obj => {
        if (!obj.isMesh) return;

        // Save original material once
        if (!obj.userData._origMaterial) {
          obj.userData._origMaterial = obj.material;
        }

        const origColor = obj.userData._origMaterial?.color?.getHex?.() || 0;
        const isFacade = this._isFacadeMesh(origColor);
        const state = isFacade ? facadeState : structureState;

        switch (state) {
          case ConstructionSequenceAnimator.STATES.COMPLETE:
            obj.material = obj.userData._origMaterial;
            break;
          case ConstructionSequenceAnimator.STATES.IN_PROGRESS:
            obj.material = isFacade ? this._animMaterials.inProgress.glass
              : (this._isCoreColor(origColor) ? this._animMaterials.inProgress.core : this._animMaterials.inProgress.concrete);
            break;
          case ConstructionSequenceAnimator.STATES.NOT_STARTED:
            obj.material = isFacade ? this._animMaterials.notStarted.glass
              : (this._isCoreColor(origColor) ? this._animMaterials.notStarted.core : this._animMaterials.notStarted.concrete);
            break;
        }
      });
    });
  }

  _isFacadeMesh(colorHex) {
    return colorHex === 0x88ccff; // glass blue
  }

  _isCoreColor(colorHex) {
    return colorHex === 0x555555;
  }

  // ─── Status summary ───────────────────────────────────────────────────────

  getStatus() {
    if (!this._timeline) return null;
    const frame = this._timeline[this._currentWeek];
    return {
      week: this._currentWeek,
      totalWeeks: this.totalWeeks,
      playing: this._playing,
      structureFloor: frame?.structureFloor || 0,
      facadeFloor: frame?.facadeFloor || 0,
      percentComplete: Math.round((this._currentWeek / this.totalWeeks) * 100)
    };
  }
}
