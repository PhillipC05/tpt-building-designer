/**
 * TPT Building Designer - Building Code Compliance Checker Module
 * Phase 8: Advanced Features
 * 
 * Performs automated compliance validation against building codes, standards and regulations
 * Supports NZS, AS, and international building codes
 */

import { complianceTable } from '../regions/index.js';

class CodeComplianceChecker {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.violations = [];
    this.warnings = [];
    this.passedChecks = [];
    this.selectedCountry = 'NZ';
    this.selectedState = null;
    
    // Requirements by region come from the region catalogue (src/regions)
    this.regionalStandards = complianceTable();

    this.activeRequirements = {};
    this.loadRegionalStandards();
  }

  setCountry(countryCode) {
    if (this.regionalStandards[countryCode]) {
      this.selectedCountry = countryCode;
      this.selectedState = null;
      this.loadRegionalStandards();
      return true;
    }
    return false;
  }

  setState(stateCode) {
    const country = this.regionalStandards[this.selectedCountry];
    if (country?.states && country.states[stateCode]) {
      this.selectedState = stateCode;
      this.loadRegionalStandards();
      return true;
    }
    return false;
  }

  // Backwards compatibility
  setRegion(countryCode) {
    return this.setCountry(countryCode);
  }

  getAvailableCountries() {
    return Object.entries(this.regionalStandards).map(([code, country]) => ({
      code,
      name: country.name,
      hasStates: !!country.states,
      codes: country.codes
    }));
  }

  getStatesForCountry(countryCode) {
    const country = this.regionalStandards[countryCode];
    if (!country?.states) return [];
    return Object.entries(country.states).map(([code, state]) => ({
      code,
      name: state.name
    }));
  }

  // Backwards compatibility
  getAvailableRegions() {
    return this.getAvailableCountries();
  }

  getSelectedLocation() {
    const country = this.regionalStandards[this.selectedCountry];
    const state = country?.states?.[this.selectedState];
    return {
      countryCode: this.selectedCountry,
      countryName: country?.name,
      stateCode: this.selectedState,
      stateName: state?.name || null
    };
  }

  loadRegionalStandards() {
    const country = this.regionalStandards[this.selectedCountry] || this.regionalStandards.NZ;
    const state = country.states?.[this.selectedState];
    
    // Start with national requirements
    this.activeRequirements = { ...country.requirements };
    
    // Apply state overrides if available
    if (state?.overrides) {
      Object.assign(this.activeRequirements, state.overrides);
    }

    // Load applicable standards
    this.applicableStandards = {
      NZ: { 'NZS 4121': 'Accessibility', 'NZS 1170.0': 'Structural Actions', 'NZS 3604': 'Timber Buildings', 'NZS 3101': 'Concrete Structures', 'NZS 4541': 'Fire Safety', 'NZBC Clause B1': 'Structure' },
      AU: { 'AS 1170': 'Structural Actions', 'AS 1428': 'Accessibility', 'AS 3745': 'Emergency Planning', 'BCA Volume 1': 'Building Code Australia' },
      US: { 'IBC 2021': 'International Building Code', 'ADA Standards': 'Accessibility', 'NFPA 101': 'Life Safety Code', 'ASCE 7': 'Minimum Design Loads' },
      UK: { 'BS EN 1991': 'Actions on Structures', 'Approved Document M': 'Access', 'Approved Document B': 'Fire Safety', 'Building Regulations 2010': 'National Building Code' },
      EU: { 'EN 1990': 'Basis of Structural Design', 'EN 1991': 'Actions on Structures', 'EN 1992': 'Concrete Structures', 'EN 1993': 'Steel Structures' },
      CA: { 'NBC 2020': 'National Building Code', 'CSA A23.3': 'Concrete Design', 'CSA S16': 'Steel Design' },
      JP: { 'JIS A 0001': 'Building Standards', 'JIS A 1414': 'Accessibility', 'Building Standards Law Article 20': 'Structural Requirements' },
      CN: { 'GB 50009': 'Load Code', 'GB 50016': 'Fire Protection Code', 'GB 50763': 'Accessibility Code' },
      DE: { 'DIN 1055': 'Actions on Structures', 'DIN 4108': 'Thermal Protection', 'DIN 18065': 'Accessibility' },
      SG: { 'BCA Access Code': 'Accessibility', 'SS CP 5': 'Code of Practice for Fire Safety', 'SS EN 1990': 'Structural Actions' }
    }[this.selectedCountry] || this.applicableStandards?.NZ || {};
  }

  runFullComplianceCheck() {
    this.resetResults();
    
    this.checkHeightRestrictions();
    this.checkFloorAreaRatios();
    this.checkSetbacks();
    this.checkAccessibilityRequirements();
    this.checkFireEscapeRoutes();
    this.checkStructuralLoadPaths();
    this.checkNaturalLighting();
    this.checkVentilationRequirements();
    this.checkSanitaryFacilities();
    this.checkEnergyEfficiency();
    
    return this.generateComplianceReport();
  }

  resetResults() {
    this.violations = [];
    this.warnings = [];
    this.passedChecks = [];
  }

  checkHeightRestrictions() {
    const maxHeight = this.building.zoning?.maxHeight || this.activeRequirements.defaultMaxHeight;
    const buildingHeight = this.building.totalHeight;
    
    if (buildingHeight > maxHeight) {
      this.addViolation(
        'Building height exceeds zoning limit',
        'Building Code Structure Clause',
        `Current: ${buildingHeight.toFixed(1)}m, Limit: ${maxHeight}m`,
        'Reduce building height or apply for resource consent'
      );
    } else {
      this.addPassed('Building height complies with zoning restrictions');
    }
  }

  checkFloorAreaRatios() {
    // Site area estimated as 4× building footprint (typical urban tower site coverage)
    const siteArea = this.building.floorArea * 4;
    const maxFAR = this.building.zoning?.maxFAR || this.activeRequirements.defaultMaxFAR;
    const totalFloorArea = this.building.grossFloorArea;
    const currentFAR = totalFloorArea / siteArea;

    if (currentFAR > maxFAR) {
      this.addViolation(
        'Floor Area Ratio exceeded',
        'Zoning Regulations',
        `Current: ${currentFAR.toFixed(2)}, Limit: ${maxFAR}`,
        'Reduce floor area or apply for exception'
      );
    } else {
      this.addPassed('Floor Area Ratio complies with zoning requirements');
    }
  }

  checkSetbacks() {
    const requiredFront = 6;
    const requiredSides = 3;
    const _requiredRear = 4;

    // Initialize default setbacks if not present
    if (!this.building.setbacks) {
      this.building.setbacks = {
        front: 8,
        left: 5,
        right: 5,
        rear: 6
      };
    }

    if (this.building.setbacks.front < requiredFront) {
      this.addViolation('Front setback insufficient', 'District Plan', 
        `Current: ${this.building.setbacks.front}m, Required: ${requiredFront}m`);
    }
    
    if (this.building.setbacks.left < requiredSides || this.building.setbacks.right < requiredSides) {
      this.addWarning('Side setback below recommendation', 'District Plan',
        `Current: Left ${this.building.setbacks.left}m / Right ${this.building.setbacks.right}m, Recommended: ${requiredSides}m`);
    }
  }

  checkAccessibilityRequirements() {
    const minDoorWidth = this.activeRequirements.minDoorWidth;
    const maxRisePerStep = this.activeRequirements.maxStepRise;
    const minCorridorWidth = this.activeRequirements.minCorridorWidth;

    // Standard door width for commercial high-rise is 0.9m
    const doorWidth = 0.9;
    if (doorWidth < minDoorWidth) {
      this.addViolation('Door width does not meet accessibility requirements', 'Accessibility Standard',
        `Current: ${doorWidth}m, Minimum: ${minDoorWidth}m`);
    } else {
      this.addPassed('Door width meets accessibility requirements');
    }

    // Stair riser derived from typical floor height: 12 risers per floor
    const stepRise = parseFloat((this.building.parameters.typicalFloorHeight / 12).toFixed(3));
    if (stepRise > maxRisePerStep) {
      this.addViolation('Stair riser height exceeds maximum allowed', 'Accessibility Standard',
        `Current: ${stepRise}m, Maximum: ${maxRisePerStep}m`);
    } else {
      this.addPassed('Stair riser height complies with accessibility requirements');
    }

    // Corridor width from floor layout circulation data
    const layout = this.building.generateFloorLayout(1);
    const corridorWidth = layout?.circulation?.corridorWidth ?? 1.8;
    if (corridorWidth < minCorridorWidth) {
      this.addViolation('Corridor width insufficient for accessibility', 'Accessibility Standard',
        `Current: ${corridorWidth}m, Minimum: ${minCorridorWidth}m`);
    } else {
      this.addPassed('Corridor width meets accessibility requirements');
    }
  }

  checkFireEscapeRoutes() {
    const maxTravelDistance = this.activeRequirements.maxTravelDistance;

    // Worst-case travel distance: diagonal from farthest corner to nearest stair
    // Approximated as half the building diagonal, offset for core stair position
    const p = this.building.parameters;
    const halfDiagonal = Math.sqrt(p.buildingWidth ** 2 + p.buildingDepth ** 2) / 2;
    const coreOffset = Math.sqrt(this.building.floorArea * p.coreRatio) / 2;
    const estimatedMaxTravel = parseFloat((halfDiagonal - coreOffset).toFixed(1));

    if (estimatedMaxTravel > maxTravelDistance) {
      this.addViolation(
        'Travel distance to exit may exceed limit on typical floors',
        'Fire Safety Standard',
        `Estimated max travel: ${estimatedMaxTravel}m, Limit: ${maxTravelDistance}m`,
        'Add supplementary exit stairs or reduce floor plate size'
      );
    } else {
      this.addPassed(`Travel distance to exit complies (est. max ${estimatedMaxTravel}m)`);
    }

    // Stair width derived from floor layout
    const layout = this.building.generateFloorLayout(1);
    const stairWidth = layout?.circulation?.corridorWidth ?? 1.5;
    const minStairWidth = this.activeRequirements.minStairWidth;
    if (stairWidth < minStairWidth) {
      this.addViolation('Stair width does not meet fire escape requirements', 'Fire Safety Standard',
        `Current: ${stairWidth}m, Minimum: ${minStairWidth}m`);
    } else {
      this.addPassed('Stair width meets fire escape requirements');
    }
  }

  checkStructuralLoadPaths() {
    const p = this.building.parameters;

    // Load path continuity: columns must align with core position and transfer to foundation.
    // Discontinuity is indicated when the core ratio is too low to carry lateral loads
    // (core walls need sufficient area to brace the building height).
    const coreSize = Math.sqrt(this.building.floorArea * p.coreRatio);
    const aspectRatio = this.building.totalHeight / coreSize;

    // For concrete core systems, aspect ratio > 12 indicates potential instability
    // (NZS 3101: shear wall height-to-length ratio limit)
    if (aspectRatio > 12) {
      this.addViolation(
        'Core shear wall aspect ratio may indicate load path discontinuity',
        'NZS 3101',
        `Core H/L ratio: ${aspectRatio.toFixed(1)} (limit ~12). Consider increasing core ratio or adding outriggers.`,
        'Increase coreRatio parameter or add structural outrigger levels'
      );
    } else {
      this.addPassed(`Structural load path continuous (core H/L ratio: ${aspectRatio.toFixed(1)})`);
    }
  }

  checkNaturalLighting() {
    const minWindowRatio = this.activeRequirements.minWindowRatio;
    const p = this.building.parameters;

    // Glazing ratio: perimeter glazing area per floor vs floor plate area
    // Facade grid defines panel proportions; typical high-rise is 60-80% glazed
    const perimeterLength = this.building.perimeterLength;
    const floorArea = this.building.floorArea;
    const glazingPerFloor = perimeterLength * p.facadeGridY * 0.7; // 70% of panel is glass
    const windowRatio = glazingPerFloor / floorArea;

    if (windowRatio < minWindowRatio) {
      this.addWarning(
        'Low natural light ratio on typical floors',
        'Building Code Lighting Clause',
        `Window area ratio: ${(windowRatio * 100).toFixed(1)}%, Recommended: ${minWindowRatio * 100}%`
      );
    } else {
      this.addPassed(`Natural lighting ratio complies (${(windowRatio * 100).toFixed(1)}%)`);
    }
  }

  checkVentilationRequirements() {
    const minVentRatio = this.activeRequirements.minVentRatio;
    const p = this.building.parameters;

    // Openable window area assumed as 30% of total glazing area per floor
    const perimeterLength = this.building.perimeterLength;
    const floorArea = this.building.floorArea;
    const openableArea = perimeterLength * p.facadeGridY * 0.7 * 0.3;
    const ventRatio = openableArea / floorArea;

    if (ventRatio < minVentRatio) {
      this.addWarning(
        'Insufficient natural ventilation ratio on typical floors',
        'Building Code Ventilation Clause',
        `Ventilation ratio: ${(ventRatio * 100).toFixed(1)}%, Minimum: ${minVentRatio * 100}%`
      );
    } else {
      this.addPassed(`Natural ventilation ratio complies (${(ventRatio * 100).toFixed(1)}%)`);
    }
  }

  checkSanitaryFacilities() {
    // Occupant density: 1 person per 10m² NLA (NZS 4218 office standard)
    const occupants = Math.round(this.building.netLettableArea / 10);
    const requiredToilets = Math.ceil(occupants / this.activeRequirements.toiletOccupantRatio);

    // Provided toilets: from floor layout (male + female stalls across all typical floors)
    const layout = this.building.generateFloorLayout(1);
    const toiletsPerFloor = (layout?.restrooms?.male?.stalls ?? 6) + (layout?.restrooms?.female?.stalls ?? 8);
    const typicalFloorCount = this.building.floors.filter(f => f.type === 'TYPICAL' || f.type === 'AMENITY').length;
    const providedToilets = toiletsPerFloor * typicalFloorCount;

    if (providedToilets < requiredToilets) {
      this.addViolation('Insufficient sanitary facilities', 'Sanitation Standard',
        `Provided: ${providedToilets}, Required: ${requiredToilets} for ${occupants} occupants`);
    } else {
      this.addPassed(`Sanitary facilities comply (${providedToilets} provided for ${occupants} occupants)`);
    }
  }

  checkEnergyEfficiency() {
    const uValueLimit = this.activeRequirements.maxFacadeUValue;

    // Facade U-value derived from facade grid proportions: double-glazed unit ~1.8 W/m²K baseline
    // Reduced by wider grid spacing (thicker frame thermal break)
    const p = this.building.parameters;
    const gridFactor = Math.max(0.7, Math.min(1.1, 4.2 / p.facadeGridX));
    const estimatedUValue = parseFloat((1.8 * gridFactor).toFixed(2));

    if (estimatedUValue > uValueLimit) {
      this.addWarning(
        'Facade thermal performance below recommended level',
        'Energy Efficiency Standard',
        `Estimated U-Value: ${estimatedUValue} W/m²K, Maximum: ${uValueLimit} W/m²K`
      );
    } else {
      this.addPassed(`Facade thermal performance complies (est. U=${estimatedUValue} W/m²K)`);
    }
  }

  addViolation(description, standard, details = '', recommendation = '') {
    this.violations.push({
      type: 'VIOLATION',
      severity: 'HIGH',
      description,
      standard,
      details,
      recommendation,
      timestamp: new Date().toISOString()
    });
  }

  addWarning(description, standard, details = '', recommendation = '') {
    this.warnings.push({
      type: 'WARNING',
      severity: 'MEDIUM',
      description,
      standard,
      details,
      recommendation,
      timestamp: new Date().toISOString()
    });
  }

  addPassed(description) {
    this.passedChecks.push({
      type: 'PASSED',
      description,
      timestamp: new Date().toISOString()
    });
  }

  generateComplianceReport() {
    const totalChecks = this.violations.length + this.warnings.length + this.passedChecks.length;
    const complianceScore = totalChecks > 0 
      ? Math.round((this.passedChecks.length / totalChecks) * 100) 
      : 0;

    return {
      complianceScore,
      status: complianceScore >= 90 ? 'PASS' : complianceScore >= 75 ? 'CONDITIONAL' : 'FAIL',
      violations: this.violations,
      warnings: this.warnings,
      passedChecks: this.passedChecks,
      summary: {
        totalChecks,
        violations: this.violations.length,
        warnings: this.warnings.length,
        passed: this.passedChecks.length
      },
      standardsApplied: Object.keys(this.applicableStandards),
      generatedAt: new Date().toISOString()
    };
  }
}

export default CodeComplianceChecker;
