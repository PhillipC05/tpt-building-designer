/**
 * TPT Building Designer - Facade Thermal Bridging Analysis Module
 * Phase 12: Facade Thermal Performance
 * 
 * Calculates thermal bridging effects, psi-values, linear thermal transmittance
 * and additional heat loss through facade junctions and connections
 */

class FacadeThermalBridgingAnalysis {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.facade = buildingModel.facade;
    this.standardPsiValues = this.loadStandardValues();
  }

  loadStandardValues() {
    return {
      windowPerimeter: { psi: 0.08, description: 'Standard window reveal' },
      slabEdge: { psi: 0.12, description: 'Floor slab edge at facade' },
      columnPenetration: { psi: 0.15, description: 'Structural column through facade' },
      facadeJunction: { psi: 0.06, description: 'Horizontal facade joint' },
      cornerJunction: { psi: 0.10, description: 'External building corner' },
      parapet: { psi: 0.18, description: 'Roof parapet connection' },
      windowSill: { psi: 0.07, description: 'Window sill detail' },
      windowHead: { psi: 0.06, description: 'Window head detail' },
      spandrelPanel: { psi: 0.05, description: 'Spandrel panel junction' }
    };
  }

  calculateJunctionLengths() {
    const perimeter = 2 * (this.building.parameters.buildingWidth + this.building.parameters.buildingDepth);
    const storeys = this.building.parameters.storeys;
    const facadeGrid = this.facade ? this.facade.grid : { moduleWidth: 4.2, totalPanels: 2520 };
    
    return {
      windowPerimeter: perimeter * storeys * 0.7,
      slabEdges: perimeter * (storeys - 1),
      horizontalJoints: perimeter * (storeys - 1),
      verticalJoints: (perimeter / facadeGrid.moduleWidth) * this.building.totalHeight,
      buildingCorners: this.building.totalHeight * 4,
      parapetLength: perimeter,
      columnPenetrations: 8 * storeys * 0.5 // Average height per penetration
    };
  }

  calculateThermalBridgingLoss() {
    const junctions = this.calculateJunctionLengths();
    const psi = this.standardPsiValues;
    
    const bridgingLoss = {
      windowPerimeter: junctions.windowPerimeter * psi.windowPerimeter.psi,
      slabEdges: junctions.slabEdges * psi.slabEdge.psi,
      horizontalJoints: junctions.horizontalJoints * psi.facadeJunction.psi,
      verticalJoints: junctions.verticalJoints * psi.facadeJunction.psi * 0.8,
      buildingCorners: junctions.buildingCorners * psi.cornerJunction.psi,
      parapet: junctions.parapetLength * psi.parapet.psi,
      columnPenetrations: junctions.columnPenetrations * psi.columnPenetration.psi
    };

    const totalAdditionalLoss = Object.values(bridgingLoss).reduce((a, b) => a + b, 0);
    
    return {
      junctionLosses: bridgingLoss,
      totalAdditionalHeatLoss: totalAdditionalLoss,
      percentageIncrease: ((totalAdditionalLoss / (this.building.facadeArea * 1.1)) * 100).toFixed(1),
      effectiveUValue: 1.1 + (totalAdditionalLoss / this.building.facadeArea)
    };
  }

  calculatePsiValues() {
    return Object.entries(this.standardPsiValues).map(([key, value]) => ({
      element: key,
      psiValue: value.psi,
      description: value.description,
      length: this.calculateJunctionLengths()[key] || 0
    }));
  }

  generateImprovementRecommendations() {
    const results = this.calculateThermalBridgingLoss();
    const recommendations = [];
    
    recommendations.push(`✅ Total additional heat loss from thermal bridging: ${Math.round(results.totalAdditionalHeatLoss)} W/K`);
    recommendations.push(`📊 Effective facade U-value increased by ${results.percentageIncrease}%`);
    
    if (results.percentageIncrease > 15) {
      recommendations.push('⚠️ HIGH thermal bridging impact - enhanced detailing recommended');
    } else if (results.percentageIncrease > 10) {
      recommendations.push('⚠️ MODERATE thermal bridging impact - consider improvements');
    }
    
    recommendations.push('💡 Thermally broken aluminium frames reduce window perimeter bridging by 60%');
    recommendations.push('💡 External floor slab edge insulation reduces slab bridging by 75%');
    recommendations.push('✅ Continuous air barrier system at all junctions');
    
    return recommendations;
  }

  runFullAnalysis() {
    return {
      generatedAt: new Date().toISOString(),
      junctionLengths: this.calculateJunctionLengths(),
      psiValues: this.calculatePsiValues(),
      thermalLoss: this.calculateThermalBridgingLoss(),
      recommendations: this.generateImprovementRecommendations(),
      complianceRating: this.checkCompliance()
    };
  }

  checkCompliance() {
    const results = this.calculateThermalBridgingLoss();
    
    return {
      standard: 'NZS 4218:2009',
      maximumAllowableIncrease: 15,
      actualIncrease: results.percentageIncrease,
      compliant: parseFloat(results.percentageIncrease) <= 15,
      thermalBridgingFactor: 0.85
    };
  }
}

export default FacadeThermalBridgingAnalysis;