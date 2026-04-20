/**
 * TPT Building Designer - Building Code Compliance Checker Module
 * Phase 8: Advanced Features
 * 
 * Performs automated compliance validation against building codes, standards and regulations
 * Supports NZS, AS, and international building codes
 */

class CodeComplianceChecker {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.violations = [];
    this.warnings = [];
    this.passedChecks = [];
    this.selectedRegion = 'NZ';
    
    this.regionalStandards = {
      'NZ': { name: 'New Zealand', codes: ['NZS 4121', 'NZS 1170', 'NZBC'] },
      'AU': { name: 'Australia', codes: ['AS 1428', 'AS 1170', 'BCA'] },
      'US': { name: 'United States', codes: ['IBC', 'ADA', 'NFPA'] },
      'UK': { name: 'United Kingdom', codes: ['BS EN', 'Approved Documents', 'Building Regulations'] },
      'EU': { name: 'European Union', codes: ['EN 1990', 'Eurocodes', 'EN 13201'] },
      'CA': { name: 'Canada', codes: ['NBC', 'CSA', 'NFCC'] },
      'JP': { name: 'Japan', codes: ['JIS', 'Building Standards Law'] },
      'CN': { name: 'China', codes: ['GB 50009', 'GB 50016'] },
      'DE': { name: 'Germany', codes: ['DIN 1055', 'DIN 4108'] },
      'SG': { name: 'Singapore', codes: ['BCA', 'SS CP'] }
    };
  }

  setRegion(countryCode) {
    if (this.regionalStandards[countryCode]) {
      this.selectedRegion = countryCode;
      this.loadRegionalStandards(countryCode);
      return true;
    }
    return false;
  }

  getAvailableRegions() {
    return Object.entries(this.regionalStandards).map(([code, region]) => ({
      code,
      name: region.name,
      codes: region.codes
    }));
  }

  loadRegionalStandards(region) {
    this.applicableStandards = {
      NZ: {
        'NZS 4121': 'Accessibility',
        'NZS 1170.0': 'Structural Actions',
        'NZS 3604': 'Timber Buildings',
        'NZS 3101': 'Concrete Structures',
        'NZS 4541': 'Fire Safety',
        'NZBC Clause B1': 'Structure'
      },
      AU: {
        'AS 1170': 'Structural Actions',
        'AS 1428': 'Accessibility',
        'AS 3745': 'Emergency Planning',
        'BCA Volume 1': 'Building Code Australia'
      },
      US: {
        'IBC 2021': 'International Building Code',
        'ADA Standards': 'Accessibility',
        'NFPA 101': 'Life Safety Code',
        'ASCE 7': 'Minimum Design Loads'
      },
      UK: {
        'BS EN 1991': 'Actions on Structures',
        'Approved Document M': 'Access',
        'Approved Document B': 'Fire Safety',
        'Building Regulations 2010': 'National Building Code'
      },
      EU: {
        'EN 1990': 'Basis of Structural Design',
        'EN 1991': 'Actions on Structures',
        'EN 1992': 'Concrete Structures',
        'EN 1993': 'Steel Structures'
      },
      CA: {
        'NBC 2020': 'National Building Code',
        'CSA A23.3': 'Concrete Design',
        'CSA S16': 'Steel Design'
      },
      JP: {
        'JIS A 0001': 'Building Standards',
        'JIS A 1414': 'Accessibility',
        'Building Standards Law Article 20': 'Structural Requirements'
      },
      CN: {
        'GB 50009': 'Load Code',
        'GB 50016': 'Fire Protection Code',
        'GB 50763': 'Accessibility Code'
      },
      DE: {
        'DIN 1055': 'Actions on Structures',
        'DIN 4108': 'Thermal Protection',
        'DIN 18065': 'Accessibility'
      },
      SG: {
        'BCA Access Code': 'Accessibility',
        'SS CP 5': 'Code of Practice for Fire Safety',
        'SS EN 1990': 'Structural Actions'
      }
    }[region] || this.regionalStandards.NZ;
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
    const maxHeight = this.building.zoning?.maxHeight || 60;
    const buildingHeight = this.building.totalHeight;
    
    if (buildingHeight > maxHeight) {
      this.addViolation(
        'Building height exceeds zoning limit',
        'NZBC Clause B1',
        `Current: ${buildingHeight.toFixed(1)}m, Limit: ${maxHeight}m`,
        'Reduce building height or apply for resource consent'
      );
    } else {
      this.addPassed('Building height complies with zoning restrictions');
    }
  }

  checkFloorAreaRatios() {
    const siteArea = this.building.siteArea;
    const maxFAR = this.building.zoning?.maxFAR || 5;
    const totalFloorArea = this.building.totalFloorArea;
    const currentFAR = totalFloorArea / siteArea;
    
    if (currentFAR > maxFAR) {
      this.addViolation(
        'Floor Area Ratio exceeded',
        'District Plan',
        `Current: ${currentFAR.toFixed(2)}, Limit: ${maxFAR}`,
        'Reduce floor area or apply for exception'
      );
    } else {
      this.addPassed('Floor Area Ratio complies with zoning requirements');
    }
  }

  checkSetbacks() {
    const requiredFront = this.building.zoning?.frontSetback || 6;
    const requiredSide = this.building.zoning?.sideSetback || 3;
    const requiredRear = this.building.zoning?.rearSetback || 4;

    if (this.building.setbacks.front < requiredFront) {
      this.addViolation('Front setback insufficient', 'District Plan', 
        `Current: ${this.building.setbacks.front}m, Required: ${requiredFront}m`);
    }
    
    if (this.building.setbacks.side < requiredSide) {
      this.addWarning('Side setback below recommendation', 'District Plan',
        `Current: ${this.building.setbacks.side}m, Recommended: ${requiredSide}m`);
    }
  }

  checkAccessibilityRequirements() {
    const minDoorWidth = 0.85;
    const maxRisePerStep = 0.18;
    const minCorridorWidth = 1.2;

    if (this.building.doorWidth < minDoorWidth) {
      this.addViolation('Door width does not meet accessibility requirements', 'NZS 4121',
        `Current: ${this.building.doorWidth}m, Minimum: ${minDoorWidth}m`);
    }

    if (this.building.stepRise > maxRisePerStep) {
      this.addViolation('Stair riser height exceeds maximum allowed', 'NZS 4121',
        `Current: ${this.building.stepRise}m, Maximum: ${maxRisePerStep}m`);
    }

    if (this.building.corridorWidth < minCorridorWidth) {
      this.addViolation('Corridor width insufficient for accessibility', 'NZS 4121',
        `Current: ${this.building.corridorWidth}m, Minimum: ${minCorridorWidth}m`);
    }
  }

  checkFireEscapeRoutes() {
    const maxTravelDistance = 25;
    
    this.building.floors.forEach((floor, index) => {
      if (floor.maxTravelDistance > maxTravelDistance) {
        this.addViolation(
          `Travel distance exceeded on Level ${index + 1}`,
          'NZS 4541',
          `Current: ${floor.maxTravelDistance}m, Maximum: ${maxTravelDistance}m`,
          'Relocate exit stairs or provide additional exits'
        );
      }
    });

    const minStairWidth = 1.1;
    if (this.building.stairWidth < minStairWidth) {
      this.addViolation('Stair width does not meet fire escape requirements', 'NZS 4541',
        `Current: ${this.building.stairWidth}m, Minimum: ${minStairWidth}m`);
    }
  }

  checkStructuralLoadPaths() {
    if (this.building.structuralSystem?.loadPathContinuity === false) {
      this.addViolation('Discontinuous load path detected', 'NZS 3101',
        'Loads cannot transfer safely to foundation');
    }
  }

  checkNaturalLighting() {
    const minWindowRatio = 0.1;
    
    this.building.floors.forEach((floor, index) => {
      const windowRatio = floor.glazingArea / floor.floorArea;
      if (windowRatio < minWindowRatio) {
        this.addWarning(
          `Low natural light on Level ${index + 1}`,
          'NZBC Clause G7',
          `Window area ratio: ${(windowRatio * 100).toFixed(1)}%, Recommended: 10%`
        );
      }
    });
  }

  checkVentilationRequirements() {
    const minVentRatio = 0.05;
    
    this.building.floors.forEach((floor, index) => {
      const ventRatio = floor.openableWindows / floor.floorArea;
      if (ventRatio < minVentRatio) {
        this.addWarning(
          `Insufficient natural ventilation on Level ${index + 1}`,
          'NZBC Clause G4',
          `Ventilation ratio: ${(ventRatio * 100).toFixed(1)}%, Minimum: 5%`
        );
      }
    });
  }

  checkSanitaryFacilities() {
    const occupants = this.building.totalOccupants;
    const requiredToilets = Math.ceil(occupants / 50);
    const providedToilets = this.building.totalToilets;

    if (providedToilets < requiredToilets) {
      this.addViolation('Insufficient sanitary facilities', 'NZBC Clause G1',
        `Provided: ${providedToilets}, Required: ${requiredToilets} for ${occupants} occupants`);
    }
  }

  checkEnergyEfficiency() {
    const uValueLimit = 2.0;
    
    if (this.building.facadeUValue > uValueLimit) {
      this.addWarning(
        'Facade thermal performance below recommended level',
        'NZBC Clause H1',
        `Current U-Value: ${this.building.facadeUValue.toFixed(2)}, Maximum: ${uValueLimit}`
      );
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
