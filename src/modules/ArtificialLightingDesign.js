/**
 * Artificial Lighting Design
 * Lumen-method sizing of luminaire counts per space type, with installed
 * power density (W/m²) for comparison against an LPD limit.
 *
 * IMPORTANT: the illuminance targets and LPD limits below are indicative
 * design values. Verify against AS/NZS 1680.2.x and the current NCC Part J6
 * tables before use in a consent or tender document.
 */

export default class ArtificialLightingDesign {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.maintenanceFactor = 0.85;  // LED lumen depreciation + dirt, cleaned on a regular cycle
    this.utilisationFactor = 0.7;   // direct/indirect LED panel in a typical office room
    this.luminaire = {
      type: 'LED recessed panel',
      lumens: 4000,
      watts: 25,                    // ~160 lm/W system efficacy
    };
  }

  /** Indicative maintained illuminance (lux) and LPD limit (W/m²) by space type. */
  static get SPACE_STANDARDS() {
    return {
      OPEN_OFFICE:   { label: 'Open-plan office',      lux: 400, lpdLimit: 4.0 },
      PRIVATE_OFFICE:{ label: 'Private office',        lux: 400, lpdLimit: 4.0 },
      MEETING:       { label: 'Meeting / conference',  lux: 300, lpdLimit: 3.5 },
      CORRIDOR:      { label: 'Corridor / circulation',lux: 150, lpdLimit: 2.5 },
      LIFT_LOBBY:    { label: 'Lift lobby',            lux: 200, lpdLimit: 3.0 },
      TOILET:        { label: 'Toilets / amenities',   lux: 200, lpdLimit: 3.0 },
      STAIR:         { label: 'Stairs',                lux: 150, lpdLimit: 2.5 },
      PLANT:         { label: 'Plant room',            lux: 200, lpdLimit: 3.0 },
      LOBBY:         { label: 'Building entry lobby',  lux: 300, lpdLimit: 4.0 },
    };
  }

  /** Lumen-method sizing for one space. */
  designSpace(key, areaM2, luxOverride = null) {
    const std = ArtificialLightingDesign.SPACE_STANDARDS[key];
    if (!std) throw new Error(`Unknown lighting space type: ${key}`);
    const targetLux = luxOverride ?? std.lux;
    const totalLumens = targetLux * areaM2;
    const lumensPerFitting = this.luminaire.lumens * this.utilisationFactor * this.maintenanceFactor;
    const fixtures = Math.max(1, Math.ceil(totalLumens / lumensPerFitting));
    const installedW = fixtures * this.luminaire.watts;
    const powerDensity = installedW / areaM2;
    return {
      key,
      label: std.label,
      areaM2: Math.round(areaM2 * 10) / 10,
      targetLux,
      fixtures,
      installedW,
      powerDensityWm2: Math.round(powerDensity * 100) / 100,
      lpdLimitWm2: std.lpdLimit,
      compliant: powerDensity <= std.lpdLimit,
      achievedLux: Math.round((fixtures * lumensPerFitting) / areaM2),
    };
  }

  /**
   * Typical-floor lighting schedule derived from the building's floor plate.
   * Space split is an assumption: office areas are net lettable area less
   * core circulation, with fixed allowances for lobbies and amenities.
   */
  generateTypicalFloorSchedule() {
    const p = this.building.parameters;
    const floorArea = this.building.floorArea;
    const netArea = floorArea * (1 - p.coreRatio);
    const split = [
      ['OPEN_OFFICE', netArea * 0.70],
      ['PRIVATE_OFFICE', netArea * 0.10],
      ['MEETING', netArea * 0.05],
      ['CORRIDOR', netArea * 0.07],
      ['LIFT_LOBBY', floorArea * 0.03],
      ['TOILET', floorArea * 0.02],
      ['STAIR', floorArea * 0.02],
    ];
    const rows = split.map(([key, area]) => this.designSpace(key, area));
    return this._summarise(rows, floorArea, 'Typical floor');
  }

  /** Whole-building estimate: typical floor × storeys, plus ground-floor lobby. */
  generateBuildingSummary() {
    const typical = this.generateTypicalFloorSchedule();
    const p = this.building.parameters;
    const lobbyArea = p.buildingWidth * p.buildingDepth * 0.5;
    const lobby = this.designSpace('LOBBY', lobbyArea);
    const fixtures = typical.totals.fixtures * (p.storeys - 1) + lobby.fixtures;
    const installedKW = (typical.totals.installedW * (p.storeys - 1) + lobby.installedW) / 1000;
    const grossArea = this.building.grossFloorArea;
    return {
      luminaire: this.luminaire,
      maintenanceFactor: this.maintenanceFactor,
      utilisationFactor: this.utilisationFactor,
      typicalFloor: typical,
      groundFloorLobby: lobby,
      totals: {
        fixtures,
        installedKW: Math.round(installedKW * 10) / 10,
        averagePowerDensityWm2: Math.round((installedKW * 1000 / grossArea) * 100) / 100,
        annualEnergyMWh: Math.round(installedKW * 2600 / 1000 * 10) / 10, // assumes 2,600 h/yr operation
      },
    };
  }

  _summarise(rows, areaBase, label) {
    const fixtures = rows.reduce((s, r) => s + r.fixtures, 0);
    const installedW = rows.reduce((s, r) => s + r.installedW, 0);
    const powerDensity = installedW / areaBase;
    const limitWeighted = rows.reduce((s, r) => s + r.lpdLimitWm2 * r.areaM2, 0) /
      rows.reduce((s, r) => s + r.areaM2, 0);
    return {
      label,
      rows,
      totals: {
        fixtures,
        installedW,
        powerDensityWm2: Math.round(powerDensity * 100) / 100,
        lpdLimitWm2: Math.round(limitWeighted * 100) / 100,
        compliant: rows.every(r => r.compliant),
      },
    };
  }

  /** Text summary for trade packs and reports. */
  getReportLines() {
    const s = this.generateBuildingSummary();
    const t = s.typicalFloor.totals;
    return [
      `Luminaire: ${this.luminaire.type}, ${this.luminaire.lumens} lm, ${this.luminaire.watts} W`,
      `Typical floor: ${t.fixtures} fixtures, ${t.installedW} W, ${t.powerDensityWm2} W/m² (limit ~${t.lpdLimitWm2} W/m²)`,
      `Building: ${s.totals.fixtures} fixtures, ${s.totals.installedKW} kW, avg ${s.totals.averagePowerDensityWm2} W/m² GFA`,
      `Lighting energy: ~${s.totals.annualEnergyMWh} MWh/yr (indicative)`,
    ];
  }
}
