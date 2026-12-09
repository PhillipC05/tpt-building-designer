/**
 * TPT Building Designer
 * Construction Risk Assessment Module
 *
 * Automated hazard identification, risk ranking matrix,
 * safety method statement generation and permit requirements.
 */

class ConstructionRiskAssessment {
  constructor(buildingModel) {
    this.building = buildingModel;

    // Risk matrix (Likelihood x Consequence)
    this.riskMatrix = {
      1: { 1: 'LOW', 2: 'LOW', 3: 'MEDIUM', 4: 'HIGH', 5: 'EXTREME' },
      2: { 1: 'LOW', 2: 'MEDIUM', 3: 'MEDIUM', 4: 'HIGH', 5: 'EXTREME' },
      3: { 1: 'MEDIUM', 2: 'MEDIUM', 3: 'HIGH', 4: 'HIGH', 5: 'EXTREME' },
      4: { 1: 'MEDIUM', 2: 'HIGH', 3: 'HIGH', 4: 'EXTREME', 5: 'EXTREME' },
      5: { 1: 'HIGH', 2: 'HIGH', 3: 'EXTREME', 4: 'EXTREME', 5: 'EXTREME' }
    };

    this.identifiedHazards = [];
    this.assessments = [];
    this.permits = [];
  }

  recalculate() {
    const storeys = this.building.parameters.storeys;
    const height = this.building.totalHeight;
    const gfa = this.building.totalFloorArea;

    this.identifiedHazards = this.identifyHazards(storeys, height, gfa);
    this.assessments = this.assessRisks(this.identifiedHazards);
    this.permits = this.identifyPermitRequirements(storeys, height);

    const riskProfile = this.calculateRiskProfile();

    return {
      hazards: this.identifiedHazards,
      riskAssessments: this.assessments,
      riskProfile,
      permitsRequired: this.permits,
      methodStatements: this.generateMethodStatements(),
      controlMeasures: this.generateControlMeasures(),
      summary: {
        totalHazards: this.identifiedHazards.length,
        highRisks: this.assessments.filter(r => r.rating === 'HIGH').length,
        extremeRisks: this.assessments.filter(r => r.rating === 'EXTREME').length,
        overallRiskRating: riskProfile.overallRating,
        safetyScore: riskProfile.safetyScore
      }
    };
  }

  identifyHazards(storeys, height, _gfa) {
    const hazards = [];

    // Working at height hazards
    hazards.push({
      id: 'HAZ-001',
      name: 'Working at Height',
      description: 'Fall from height during construction activities',
      category: 'FALLS',
      likelihood: 4,
      consequence: 5,
      applicable: height > 3
    });

    hazards.push({
      id: 'HAZ-002',
      name: 'Crane Lifting Operations',
      description: 'Load falling during lifting operations',
      category: 'LIFTING',
      likelihood: 3,
      consequence: 5,
      applicable: storeys > 5
    });

    hazards.push({
      id: 'HAZ-003',
      name: 'Scaffolding Collapse',
      description: 'Structural failure of temporary access systems',
      category: 'STRUCTURAL',
      likelihood: 2,
      consequence: 5,
      applicable: storeys > 3
    });

    hazards.push({
      id: 'HAZ-004',
      name: 'Falling Objects',
      description: 'Material falling from elevated levels',
      category: 'FALLS',
      likelihood: 4,
      consequence: 4,
      applicable: true
    });

    hazards.push({
      id: 'HAZ-005',
      name: 'Excavation Collapse',
      description: 'Trench or excavation failure',
      category: 'GROUND',
      likelihood: 2,
      consequence: 5,
      applicable: true
    });

    hazards.push({
      id: 'HAZ-006',
      name: 'Fire Hazard',
      description: 'Fire during construction works',
      category: 'FIRE',
      likelihood: 3,
      consequence: 4,
      applicable: true
    });

    hazards.push({
      id: 'HAZ-007',
      name: 'Confined Space Entry',
      description: 'Entry into enclosed spaces with limited access',
      category: 'CONFINED_SPACE',
      likelihood: 2,
      consequence: 5,
      applicable: storeys > 20
    });

    hazards.push({
      id: 'HAZ-008',
      name: 'Wind Exposure',
      description: 'High wind effects at elevated work levels',
      category: 'ENVIRONMENTAL',
      likelihood: 3,
      consequence: 4,
      applicable: height > 50
    });

    hazards.push({
      id: 'HAZ-009',
      name: 'Heavy Plant Interaction',
      description: 'Interaction between workers and mobile plant',
      category: 'PLANT',
      likelihood: 3,
      consequence: 4,
      applicable: true
    });

    hazards.push({
      id: 'HAZ-010',
      name: 'Electrical Hazard',
      description: 'Electrical shock from temporary site services',
      category: 'ELECTRICAL',
      likelihood: 3,
      consequence: 4,
      applicable: true
    });

    return hazards.filter(h => h.applicable);
  }

  assessRisks(hazards) {
    return hazards.map(hazard => {
      const rating = this.riskMatrix[hazard.likelihood][hazard.consequence];

      return {
        ...hazard,
        rating,
        riskScore: hazard.likelihood * hazard.consequence,
        priority: rating === 'EXTREME' ? 'IMMEDIATE' :
                  rating === 'HIGH' ? 'URGENT' :
                  rating === 'MEDIUM' ? 'SCHEDULED' : 'ROUTINE'
      };
    }).sort((a, b) => b.riskScore - a.riskScore);
  }

  calculateRiskProfile() {
    const scores = this.assessments.map(a => a.riskScore);
    const totalScore = scores.reduce((sum, s) => sum + s, 0);
    const maxPossibleScore = this.assessments.length * 25;
    const safetyScore = Math.round(100 - (totalScore / maxPossibleScore * 100));

    return {
      totalRiskScore: totalScore,
      averageRiskScore: totalScore / this.assessments.length,
      safetyScore,
      overallRating: safetyScore >= 80 ? 'LOW' : safetyScore >= 60 ? 'MEDIUM' : safetyScore >= 40 ? 'HIGH' : 'EXTREME'
    };
  }

  identifyPermitRequirements(storeys, height) {
    const permits = [];

    permits.push({ name: 'Building Consent', required: true, authority: 'Local Council' });
    permits.push({ name: 'Site Work Permit', required: true, authority: 'Local Council' });
    permits.push({ name: 'Traffic Management Plan', required: true, authority: 'Roading Authority' });

    if (height > 15) {
      permits.push({ name: 'Crane Operation Permit', required: true, authority: 'WorkSafe' });
    }

    if (storeys > 10) {
      permits.push({ name: 'High Rise Construction Permit', required: true, authority: 'WorkSafe' });
    }

    permits.push({ name: 'Excavation Permit', required: true, authority: 'Local Council' });
    permits.push({ name: 'Fire Safety Permit', required: true, authority: 'Fire Service' });
    permits.push({ name: 'Noise Control Permit', required: true, authority: 'Local Council' });

    return permits;
  }

  generateControlMeasures() {
    return this.assessments.map(assessment => {
      const controls = [];

      switch(assessment.category) {
        case 'FALLS':
          controls.push('Edge protection system compliant with AS/NZS 4994');
          controls.push('Fall arrest harnesses with anchor points');
          controls.push('Safety netting at every 10m vertical interval');
          break;
        case 'LIFTING':
          controls.push('Lift plan prepared for every critical lift');
          controls.push('Certified lifting gear daily inspection');
          controls.push('Exclusion zones established during lifting');
          break;
        case 'STRUCTURAL':
          controls.push('Engineered scaffold design by chartered engineer');
          controls.push('Regular inspection regime every 7 days');
          controls.push('Loading restrictions clearly marked');
          break;
        default:
          controls.push('Standard site safety procedures apply');
      }

      return {
        hazard: assessment.name,
        riskRating: assessment.rating,
        controls
      };
    });
  }

  generateMethodStatements() {
    return this.assessments
      .filter(a => ['HIGH', 'EXTREME'].includes(a.rating))
      .map(assessment => ({
        activity: assessment.name,
        riskLevel: assessment.rating,
        requiredCompetency: assessment.rating === 'EXTREME' ? 'Advanced' : 'Intermediate',
        supervisionRequired: assessment.rating === 'EXTREME' ? 'Continuous' : 'Regular',
        approvalRequired: assessment.rating === 'EXTREME' ? 'Site Manager' : 'Foreman',
        preChecks: [
          'Toolbox talk completed with all workers',
          'Equipment inspection documented',
          'Permit to work validated',
          'Emergency procedures briefed'
        ]
      }));
  }

  getReport() {
    const results = this.recalculate();

    return {
      title: 'Construction Risk Assessment',
      assessmentDate: new Date().toISOString(),
      project: this.building.id,
      results,
      summary: results.summary
    };
  }
}

export default ConstructionRiskAssessment;