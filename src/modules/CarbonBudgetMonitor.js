/**
 * Carbon Budget Monitor
 * Real-time carbon budget tracking against user-defined or preset targets.
 * Wraps CarbonFootprintCalculator output and computes budget status.
 */

export default class CarbonBudgetMonitor {
  constructor(buildingModel) {
    this.building = buildingModel;
    // Default budget: NZ Climate Commission pathway
    this._budgetTCO2e = null; // null = not set yet; set on first getStatus() call
  }

  // ─── Preset targets ───────────────────────────────────────────────────────

  static get PRESETS() {
    return {
      NZ_PATHWAY:  { label: 'NZ Pathway (1.5°C)',  kgPerM2: 600 },
      GREEN_STAR_6: { label: 'Green Star 6★',       kgPerM2: 500 },
      LEED_PLATINUM:{ label: 'LEED Platinum',       kgPerM2: 450 },
      NET_ZERO:    { label: 'Net Zero Embodied',    kgPerM2: 0   }
    };
  }

  setBudget(tCO2e) {
    this._budgetTCO2e = tCO2e;
  }

  /** The current target in tCO2e, or null if none has been set. Does not set a default. */
  get budgetTCO2e() {
    return this._budgetTCO2e;
  }

  setBudgetFromPreset(presetKey) {
    const preset = CarbonBudgetMonitor.PRESETS[presetKey];
    if (!preset) throw new Error(`Unknown preset: ${presetKey}`);
    const gfa = this.building.grossFloorArea;
    this._budgetTCO2e = (preset.kgPerM2 * gfa) / 1000; // convert kg → tonnes
  }

  _ensureBudget() {
    if (this._budgetTCO2e === null) {
      this.setBudgetFromPreset('NZ_PATHWAY');
    }
  }

  // ─── Status ───────────────────────────────────────────────────────────────

  getStatus() {
    this._ensureBudget();

    const carbonModule = this.building.carbon;
    if (!carbonModule) {
      return { error: 'CarbonFootprintCalculator not attached to building' };
    }

    const footprint = carbonModule.calculateFullFootprint();
    const actualTCO2e = footprint.summary.totalEmbodiedCarbon / 1000; // kg → t
    const budget = this._budgetTCO2e;
    const percentUsed = budget > 0 ? Math.round((actualTCO2e / budget) * 100) : 100;
    const overBudget = actualTCO2e > budget;
    const remainingTCO2e = Math.round(budget - actualTCO2e);

    const biggestContributor = this._findBiggestContributor(footprint.embodiedCarbon.materials);
    const substitutionSuggestions = this._generateSubstitutions(footprint.embodiedCarbon.materials, actualTCO2e);

    const status = percentUsed >= 100 ? 'OVER_BUDGET'
      : percentUsed >= 85 ? 'WARNING'
      : 'ON_TRACK';

    return {
      budget: Math.round(budget),
      actual: Math.round(actualTCO2e),
      percentUsed,
      remainingTCO2e,
      overBudget,
      status,
      budgetPerM2: Math.round((budget * 1000) / this.building.grossFloorArea),
      actualPerM2: footprint.summary.embodiedPerSqm,
      biggestContributor,
      substitutionSuggestions,
      presets: this._getPresetComparisons()
    };
  }

  _findBiggestContributor(materials) {
    if (!materials || materials.length === 0) return null;
    const top = materials.reduce((a, b) => a.emissions > b.emissions ? a : b);
    return {
      material: top.material,
      emissionsTCO2e: Math.round(top.emissions / 1000),
      percentage: top.percentage
    };
  }

  _generateSubstitutions(materials, totalTCO2e) {
    const suggestions = [];
    if (!materials) return suggestions;

    const concrete = materials.find(m => m.material === 'Concrete');
    if (concrete && concrete.percentage > 35) {
      const saving = Math.round(concrete.emissions * 0.22 / 1000);
      suggestions.push({
        measure: 'Low-carbon concrete (30% GGBS replacement)',
        savingTCO2e: saving,
        savingPercent: Math.round((saving / totalTCO2e) * 100),
        costImpact: 'LOW',
        priority: 'HIGH'
      });
      const cltSaving = Math.round(concrete.emissions * 0.45 / 1000);
      suggestions.push({
        measure: 'CLT (Cross-Laminated Timber) floor system',
        savingTCO2e: cltSaving,
        savingPercent: Math.round((cltSaving / totalTCO2e) * 100),
        costImpact: 'NEUTRAL',
        priority: 'HIGH'
      });
    }

    const steel = materials.find(m => m.material?.includes('Steel') || m.material?.includes('steel'));
    if (steel && steel.percentage > 20) {
      const saving = Math.round(steel.emissions * 0.35 / 1000);
      suggestions.push({
        measure: 'High recycled-content structural steel (90%+ scrap)',
        savingTCO2e: saving,
        savingPercent: Math.round((saving / totalTCO2e) * 100),
        costImpact: 'LOW',
        priority: 'MEDIUM'
      });
    }

    const aluminium = materials.find(m => m.material?.includes('Aluminium'));
    if (aluminium && aluminium.percentage > 10) {
      const saving = Math.round(aluminium.emissions * 0.3 / 1000);
      suggestions.push({
        measure: 'Recycled aluminium facade framing',
        savingTCO2e: saving,
        savingPercent: Math.round((saving / totalTCO2e) * 100),
        costImpact: 'LOW',
        priority: 'MEDIUM'
      });
    }

    return suggestions.slice(0, 3);
  }

  _getPresetComparisons() {
    const gfa = this.building.grossFloorArea;
    return Object.entries(CarbonBudgetMonitor.PRESETS).map(([key, p]) => ({
      key,
      label: p.label,
      budgetTCO2e: Math.round((p.kgPerM2 * gfa) / 1000),
      budgetPerM2: p.kgPerM2
    }));
  }

  // ─── Summary text ─────────────────────────────────────────────────────────

  getSummaryText() {
    const s = this.getStatus();
    if (s.error) return s.error;
    const direction = s.overBudget ? `${Math.abs(s.remainingTCO2e)} t over budget` : `${s.remainingTCO2e} t remaining`;
    return `Carbon: ${s.actual} tCO₂e (${s.percentUsed}% of ${s.budget} t budget) — ${direction}`;
  }
}
