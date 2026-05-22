/**
 * TPT Building Designer - Parametric Constraint Solver Module
 * Phase 15: Parametric System Intelligence
 * 
 * Manages parametric relationships, dependency resolution, constraint validation
 * and automatic parameter propagation across the building model
 */

class ParametricConstraintSolver {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.constraints = [];
    this.dependencyGraph = new Map();
    this.parameterRegistry = new Map();
  }

  registerParameter(parameterPath, dependencies, calculationFunction) {
    this.parameterRegistry.set(parameterPath, {
      path: parameterPath,
      dependencies: dependencies,
      calculator: calculationFunction,
      lastUpdated: null
    });

    dependencies.forEach(dep => {
      if (!this.dependencyGraph.has(dep)) {
        this.dependencyGraph.set(dep, []);
      }
      this.dependencyGraph.get(dep).push(parameterPath);
    });
  }

  defineStandardConstraints() {
    // Floor height constraints
    this.registerParameter(
      'totalHeight',
      ['storeys', 'typicalFloorHeight', 'groundFloorHeight'],
      (params) => {
        return params.groundFloorHeight + (params.storeys - 1) * params.typicalFloorHeight;
      }
    );

    // Floor area constraints
    this.registerParameter(
      'grossFloorArea',
      ['buildingWidth', 'buildingDepth', 'storeys'],
      (params) => {
        return params.buildingWidth * params.buildingDepth * params.storeys;
      }
    );

    // Facade area constraints
    this.registerParameter(
      'facadeArea',
      ['buildingWidth', 'buildingDepth', 'totalHeight'],
      (params) => {
        return 2 * (params.buildingWidth + params.buildingDepth) * params.totalHeight;
      }
    );

    // Structural constraints
    this.registerParameter(
      'coreWidth',
      ['buildingWidth'],
      (params) => {
        return params.buildingWidth * 0.47;
      }
    );

    // Lift count constraints
    this.registerParameter(
      'liftCount',
      ['storeys', 'grossFloorArea'],
      (params) => {
        return Math.max(4, Math.ceil(params.storeys / 8));
      }
    );

    // Material quantity constraints
    this.registerParameter(
      'totalConcrete',
      ['grossFloorArea'],
      (params) => {
        return params.grossFloorArea * 0.25;
      }
    );

    this.registerParameter(
      'totalSteel',
      ['grossFloorArea'],
      (params) => {
        return params.grossFloorArea * 0.11;
      }
    );
  }

  solveConstraints(changedParameter) {
    const updatedValues = {};
    const visited = new Set();
    const queue = [changedParameter];

    while (queue.length > 0) {
      const param = queue.shift();
      if (visited.has(param)) continue;
      visited.add(param);

      const dependents = this.dependencyGraph.get(param) || [];
      
      dependents.forEach(depParam => {
        const definition = this.parameterRegistry.get(depParam);
        if (definition) {
          const dependencyValues = {};
          definition.dependencies.forEach(dep => {
            dependencyValues[dep] = this.getParameterValue(dep);
          });
          
          const newValue = definition.calculator(dependencyValues);
          this.setParameterValue(depParam, newValue);
          updatedValues[depParam] = newValue;
          
          queue.push(depParam);
        }
      });
    }

    return {
      changedParameter: changedParameter,
      updatedValues: updatedValues,
      affectedParameters: Object.keys(updatedValues).length,
      timestamp: Date.now()
    };
  }

  getParameterValue(parameterPath) {
    const parts = parameterPath.split('.');
    let value = this.building;
    
    parts.forEach(part => {
      if (value && typeof value === 'object') {
        value = value[part];
      }
    });
    
    return value;
  }

  setParameterValue(parameterPath, value) {
    const parts = parameterPath.split('.');
    let target = this.building;
    
    for (let i = 0; i < parts.length - 1; i++) {
      if (!target[parts[i]]) target[parts[i]] = {};
      target = target[parts[i]];
    }
    
    target[parts[parts.length - 1]] = value;
  }

  validateAllConstraints() {
    const violations = [];
    
    this.parameterRegistry.forEach((def, path) => {
      const currentValue = this.getParameterValue(path);
      const dependencyValues = {};
      
      def.dependencies.forEach(dep => {
        dependencyValues[dep] = this.getParameterValue(dep);
      });
      
      const calculatedValue = def.calculator(dependencyValues);
      const tolerance = Math.abs(calculatedValue) * 0.005;
      
      if (Math.abs(currentValue - calculatedValue) > tolerance) {
        violations.push({
          parameter: path,
          currentValue: currentValue,
          expectedValue: calculatedValue,
          deviation: ((currentValue - calculatedValue) / calculatedValue * 100).toFixed(2)
        });
      }
    });

    return {
      valid: violations.length === 0,
      violations: violations,
      totalConstraints: this.parameterRegistry.size,
      passedConstraints: this.parameterRegistry.size - violations.length
    };
  }

  generateDependencyReport() {
    return {
      totalParameters: this.parameterRegistry.size,
      totalDependencies: Array.from(this.dependencyGraph.values()).reduce((a, b) => a + b.length, 0),
      constraints: Array.from(this.parameterRegistry.values()).map(p => ({
        parameter: p.path,
        dependencies: p.dependencies
      })),
      validation: this.validateAllConstraints()
    };
  }
}

export default ParametricConstraintSolver;