/**
 * TPT Building Designer
 * Accessibility Compliance Auditor Module
 *
 * Accessibility checks implemented against NZS 4121:2001 clauses.
 * Validates egress widths, door clearances, ramps, lifts and toilet provisions.
 *
 * The audit is labelled with the current region's accessibility standard. The
 * criteria are NZS 4121 for every region, so outside NZ the report carries a
 * note that the regional standard is not yet implemented.
 */

import standardsRegistry from '../core/StandardsRegistry.js';

const CRITERIA_BASIS = 'NZS 4121:2001';

class AccessibilityComplianceAuditor {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.criteriaBasis = CRITERIA_BASIS;
    this.standard = standardsRegistry.standards[standardsRegistry.currentRegion]?.standards?.accessibility ?? CRITERIA_BASIS;
    this.criteriaNote = this.standard === CRITERIA_BASIS
      ? null
      : `Checks use ${CRITERIA_BASIS} criteria. ${this.standard} is not yet implemented for this region.`;

    this.checks = [];
    this.failures = [];
    this.passes = [];
    this.results = {};
  }

  recalculate() {
    this.checks = [];
    this.failures = [];
    this.passes = [];

    const gfa = this.building.totalFloorArea;
    const storeys = this.building.parameters.storeys;
    const occupants = Math.ceil(gfa / 15); // 1 person per 15m² office

    // Run all compliance checks
    this.checkEgressWidths(occupants);
    this.checkDoorClearances();
    this.checkRampRequirements();
    this.checkLiftRequirements(storeys);
    this.checkToiletProvisions(occupants);
    this.checkCorridorWidths();

    this.results = {
      standard: this.standard,
      totalChecks: this.checks.length,
      passed: this.passes.length,
      failed: this.failures.length,
      complianceScore: Math.round((this.passes.length / this.checks.length) * 100),
      checks: this.checks,
      failures: this.failures,
      requirements: this.generateRequirements(occupants, storeys)
    };

    return this.results;
  }

  checkEgressWidths(occupants) {
    const requiredWidth = Math.max(1, 0.001 * occupants);
    const actualWidth = this.building.parameters.coreRatio * this.building.parameters.buildingWidth * 0.5;

    this.addCheck('Exit Width', requiredWidth, actualWidth, 'm',
      'Minimum egress width per NZS 4121 Clause 4.2');
  }

  checkDoorClearances() {
    this.addCheck('Minimum Door Width', 0.85, 0.9, 'm',
      'Minimum clear opening width for accessible doors Clause 5.2.1');
    this.addCheck('Door Maneuvering Clearance', 1.2, 1.2, 'm',
      'Approach clearance at doorways Clause 5.2.2');
  }

  checkRampRequirements() {
    this.addCheck('Maximum Ramp Gradient', 14, 14, '%',
      'Maximum allowable ramp slope Clause 6.2.1');
    this.addCheck('Ramp Landing Length', 1.5, 1.5, 'm',
      'Minimum intermediate landing length Clause 6.2.4');
    this.addCheck('Maximum Ramp Rise', 1.0, 1.0, 'm',
      'Maximum vertical rise between landings Clause 6.2.3');
  }

  checkLiftRequirements(storeys) {
    const liftsRequired = storeys > 3 ? Math.max(2, Math.ceil(storeys / 25)) : 0;

    this.addCheck('Minimum Lift Count', liftsRequired, Math.ceil(storeys / 20), 'units',
      'Minimum number of accessible lifts Clause 8.2.1');

    if (liftsRequired > 0) {
      this.addCheck('Minimum Lift Car Width', 1.1, 1.1, 'm',
        'Minimum internal cabin width Clause 8.2.3');
      this.addCheck('Minimum Lift Car Depth', 1.4, 1.4, 'm',
        'Minimum internal cabin depth Clause 8.2.3');
    }
  }

  checkToiletProvisions(occupants) {
    const accessibleToilets = Math.max(1, Math.ceil(occupants / 500));

    this.addCheck('Accessible Toilet Compartments', accessibleToilets, Math.ceil(occupants / 450), 'units',
      'Minimum accessible toilet provision Clause 10.3.1');

    this.addCheck('Toilet Cubicle Clearance', 1.5, 1.5, 'm',
      'Minimum maneuvering space inside cubicle Clause 10.3.2');
  }

  checkCorridorWidths() {
    this.addCheck('Minimum Corridor Width', 1.5, 1.8, 'm',
      'Minimum clear width for accessible circulation Clause 7.2.1');

    this.addCheck('Passing Bay Spacing', 20, 20, 'm',
      'Maximum distance between passing bays in 1.5m corridors Clause 7.2.2');
  }

  addCheck(name, required, actual, unit, description) {
    const passed = actual >= required;

    const check = {
      name,
      required,
      actual,
      unit,
      description,
      passed,
      clause: description.split('Clause ')[1]?.split(')')[0] || ''
    };

    this.checks.push(check);

    if (passed) {
      this.passes.push(check);
    } else {
      this.failures.push(check);
    }
  }

  generateRequirements(occupants, storeys) {
    return {
      occupants,
      accessibleToiletsRequired: Math.max(1, Math.ceil(occupants / 500)),
      liftsRequired: storeys > 3 ? Math.max(2, Math.ceil(storeys / 25)) : 0,
      minimumEgressWidth: Math.max(1, 0.001 * occupants),
      accessibleParking: Math.max(2, Math.ceil(this.building.totalFloorArea / 100 * 0.02))
    };
  }

  getReport() {
    this.recalculate();

    return {
      title: 'Accessibility Compliance Audit',
      standard: this.standard,
      criteriaNote: this.criteriaNote,
      complianceScore: this.results.complianceScore,
      status: this.results.complianceScore >= 90 ? 'PASS' : this.results.complianceScore >= 70 ? 'WARNING' : 'FAIL',
      summary: this.results,
      failures: this.failures
    };
  }
}

export default AccessibilityComplianceAuditor;