/**
 * Climate Scenario Modeller
 * Projects building operational energy and carbon over a 100-year design life
 * under three IPCC warming scenarios (1.5°C, 2.0°C, 3.0°C).
 *
 * Sources:
 *  - Cooling demand multipliers: IPCC AR6 WG2 Chapter 9 (urban heat island / CDD projections)
 *  - NZ grid decarbonisation: MBIE NZ Energy Strategy 2024 (95% renewable by 2035)
 *  - Baseline energy from EnergyModelling module
 */

export default class ClimateScenarioModeller {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  // ─── Scenario definitions ─────────────────────────────────────────────────

  static get SCENARIOS() {
    return {
      '1.5C': {
        label: '1.5°C Pathway',
        color: '#10b981',
        // Fractional additional cooling demand above baseline by year-offset from 2026
        coolingDemandMultiplier: year => {
          // Linear ramp: +5% by 2050 (24yr), +8% by 2100 (74yr)
          if (year <= 24) return 1 + (year / 24) * 0.05;
          return 1.05 + ((year - 24) / 50) * 0.03;
        },
        gridCarbonFactor: year => ClimateScenarioModeller._nzGridFactor(year, 'optimistic')
      },
      '2.0C': {
        label: '2.0°C Scenario',
        color: '#f59e0b',
        coolingDemandMultiplier: year => {
          if (year <= 24) return 1 + (year / 24) * 0.12;
          return 1.12 + ((year - 24) / 50) * 0.08;
        },
        gridCarbonFactor: year => ClimateScenarioModeller._nzGridFactor(year, 'moderate')
      },
      '3.0C': {
        label: '3.0°C Scenario',
        color: '#ef4444',
        coolingDemandMultiplier: year => {
          if (year <= 24) return 1 + (year / 24) * 0.25;
          return 1.25 + ((year - 24) / 50) * 0.20;
        },
        gridCarbonFactor: year => ClimateScenarioModeller._nzGridFactor(year, 'pessimistic')
      }
    };
  }

  // NZ grid carbon factor (kgCO₂/kWh) trajectory by year-offset
  static _nzGridFactor(year, trajectory) {
    // Current NZ grid ~0.14 kgCO₂/kWh (already ~85% renewable)
    const base = 0.14;
    switch (trajectory) {
      case 'optimistic':
        // Reaches near-zero by 2035 (year 9) due to policy, stays low
        if (year <= 9) return base * (1 - (year / 9) * 0.85);
        return base * 0.15 + (year > 50 ? 0.01 : 0); // residual grid emissions
      case 'moderate':
        // Reaches near-zero by 2040 (year 14)
        if (year <= 14) return base * (1 - (year / 14) * 0.80);
        return base * 0.20;
      case 'pessimistic':
        // Slower transition; still 50% renewable in 2050 (year 24)
        if (year <= 24) return base * (1 - (year / 24) * 0.50);
        return base * 0.50;
      default:
        return base;
    }
  }

  // ─── Main calculation ─────────────────────────────────────────────────────

  modelScenarios(designLifeYears = 100) {
    const baseEnergy = this._getBaselineEnergy();
    const results = {};

    Object.entries(ClimateScenarioModeller.SCENARIOS).forEach(([key, scenario]) => {
      results[key] = this._modelScenario(scenario, baseEnergy, designLifeYears);
    });

    return {
      baselineYear: 2026,
      designLifeYears,
      baselineEnergy: baseEnergy,
      scenarios: results,
      summary: this._buildSummary(results, designLifeYears)
    };
  }

  _getBaselineEnergy() {
    const energyModule = this.building.energy;
    if (energyModule?.consumption) {
      return {
        annualElectricityKWh: energyModule.consumption.electricity?.annual || this.building.grossFloorArea * 200,
        annualGasMJ: energyModule.consumption.gas?.annual || this.building.grossFloorArea * 400,
        annualCoolingKWh: this.building.grossFloorArea * 180,
        annualHeatingKWh: this.building.grossFloorArea * 95
      };
    }
    // Fallback estimates
    const gfa = this.building.grossFloorArea;
    return {
      annualElectricityKWh: gfa * 200,
      annualGasMJ: gfa * 400,
      annualCoolingKWh: gfa * 180,
      annualHeatingKWh: gfa * 95
    };
  }

  _modelScenario(scenario, baseEnergy, years) {
    const annualData = [];
    let cumulativeCarbon = 0;

    for (let y = 0; y < years; y++) {
      const coolingMult = scenario.coolingDemandMultiplier(y);
      const gridFactor = scenario.gridCarbonFactor(y); // kgCO₂/kWh

      const electricityKWh = baseEnergy.annualElectricityKWh +
        (baseEnergy.annualCoolingKWh * (coolingMult - 1)); // extra cooling on top of baseline

      const carbonKgFromElec = electricityKWh * gridFactor;
      const carbonKgFromGas = (baseEnergy.annualGasMJ / 3.6) * 0.21; // 0.21 kgCO₂/kWh for gas

      const annualCarbonKg = carbonKgFromElec + carbonKgFromGas;
      cumulativeCarbon += annualCarbonKg;

      annualData.push({
        year: 2026 + y,
        electricityKWh: Math.round(electricityKWh),
        coolingMultiplier: Math.round(coolingMult * 100) / 100,
        gridCarbonFactor: Math.round(gridFactor * 1000) / 1000,
        annualCarbonTCO2e: Math.round(annualCarbonKg / 100) / 10,
        cumulativeCarbonTCO2e: Math.round(cumulativeCarbon / 100) / 10
      });
    }

    const totalCarbonTCO2e = Math.round(cumulativeCarbon / 1000);
    const carbonPerM2 = Math.round(cumulativeCarbon / this.building.grossFloorArea);

    return {
      label: scenario.label,
      color: scenario.color,
      annualData,
      totalOperationalCarbonTCO2e: totalCarbonTCO2e,
      carbonPerM2PerYear: Math.round(carbonPerM2 / years),
      peakCoolingDemandMultiplier: Math.round(scenario.coolingDemandMultiplier(years) * 100) / 100,
      // Milestone years
      milestones: {
        year2030: annualData[4] || null,
        year2050: annualData[24] || null,
        year2075: annualData[49] || null,
        year2100: annualData[74] || null
      }
    };
  }

  _buildSummary(results, _years) {
    const _keys = Object.keys(results);
    return {
      bestCase: {
        scenario: results['1.5C'].label,
        totalCarbonTCO2e: results['1.5C'].totalOperationalCarbonTCO2e
      },
      worstCase: {
        scenario: results['3.0C'].label,
        totalCarbonTCO2e: results['3.0C'].totalOperationalCarbonTCO2e
      },
      carbonRangeSpread: results['3.0C'].totalOperationalCarbonTCO2e - results['1.5C'].totalOperationalCarbonTCO2e,
      recommendation: this._buildRecommendation(results)
    };
  }

  _buildRecommendation(results) {
    const spread = results['3.0C'].totalOperationalCarbonTCO2e - results['1.5C'].totalOperationalCarbonTCO2e;
    const base = results['1.5C'].totalOperationalCarbonTCO2e;
    const ratio = spread / base;

    if (ratio > 0.5) {
      return 'HIGH climate risk — building operational carbon is significantly sensitive to warming trajectory. Consider passive cooling upgrades, thermal mass, and on-site renewable generation to hedge against high-warming scenarios.';
    } else if (ratio > 0.2) {
      return 'MODERATE climate risk — some sensitivity to warming trajectory. Façade improvements and heat pump efficiency upgrades recommended.';
    }
    return 'LOW climate risk — operational carbon is relatively resilient across warming scenarios, primarily due to NZ grid decarbonisation trajectory.';
  }

  // ─── Report-ready table ───────────────────────────────────────────────────

  getReportTable() {
    const results = this.modelScenarios();
    const rows = [];
    const milestoneYears = [2030, 2050, 2075, 2100, 2126];

    milestoneYears.forEach(yr => {
      const yearOffset = yr - results.baselineYear;
      if (yearOffset < 0 || yearOffset >= results.designLifeYears) return;

      const row = { year: yr };
      Object.entries(results.scenarios).forEach(([key, s]) => {
        const data = s.annualData[Math.min(yearOffset, s.annualData.length - 1)];
        row[key + '_cumulative'] = data?.cumulativeCarbonTCO2e || 0;
        row[key + '_annual'] = data?.annualCarbonTCO2e || 0;
        row[key + '_cooling_mult'] = data?.coolingMultiplier || 1;
      });
      rows.push(row);
    });

    return { ...results, reportRows: rows };
  }
}
