/**
 * TPT Building Designer - REST API Interface
 * Phase 18: External Integration System
 * 
 * Complete API endpoints for building model access,
 * module execution, result retrieval and batch operations
 */

class RESTApiInterface {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.endpoints = this.registerEndpoints();
    this.rateLimits = {
      maxRequestsPerMinute: 60,
      requestCount: 0,
      windowStart: Date.now()
    };
  }

  registerEndpoints() {
    return {
      '/api/v1/building': {
        method: 'GET',
        description: 'Get full building model data',
        handler: this.getBuildingModel.bind(this)
      },
      '/api/v1/building/parameters': {
        method: 'GET',
        description: 'Get building parameters',
        handler: this.getParameters.bind(this)
      },
      '/api/v1/building/parameters': {
        method: 'PUT',
        description: 'Update building parameters',
        handler: this.updateParameter.bind(this)
      },
      '/api/v1/modules': {
        method: 'GET',
        description: 'List available analysis modules',
        handler: this.listModules.bind(this)
      },
      '/api/v1/modules/:module/run': {
        method: 'POST',
        description: 'Execute specific analysis module',
        handler: this.runModule.bind(this)
      },
      '/api/v1/reports/all': {
        method: 'GET',
        description: 'Get all module reports',
        handler: this.getAllReports.bind(this)
      },
      '/api/v1/export/ifc': {
        method: 'GET',
        description: 'Export building in IFC format',
        handler: this.exportIFC.bind(this)
      },
      '/api/v1/export/reports': {
        method: 'GET',
        description: 'Generate and download all reports',
        handler: this.exportReports.bind(this)
      },
      '/api/v1/calculate/batch': {
        method: 'POST',
        description: 'Run batch parameter sensitivity analysis',
        handler: this.batchCalculation.bind(this)
      }
    };
  }

  handleRequest(path, method, body = {}) {
    if (!this.checkRateLimit()) {
      return this.createResponse(429, { error: 'Rate limit exceeded' });
    }

    const endpoint = this.matchEndpoint(path, method);
    
    if (!endpoint) {
      return this.createResponse(404, { error: 'Endpoint not found' });
    }

    try {
      const result = endpoint.handler(body);
      return this.createResponse(200, result);
    } catch (error) {
      return this.createResponse(500, { error: error.message });
    }
  }

  matchEndpoint(path, method) {
    for (const [route, config] of Object.entries(this.endpoints)) {
      if (config.method === method && this.routeMatches(route, path)) {
        return config;
      }
    }
    return null;
  }

  routeMatches(route, path) {
    const routeParts = route.split('/');
    const pathParts = path.split('/');
    
    if (routeParts.length !== pathParts.length) return false;
    
    return routeParts.every((part, i) => 
      part.startsWith(':') || part === pathParts[i]
    );
  }

  getBuildingModel() {
    return {
      id: this.building.id,
      parameters: this.building.parameters,
      grossFloorArea: this.building.grossFloorArea,
      totalHeight: this.building.totalHeight,
      storeys: this.building.parameters.storeys,
      floors: this.building.floors.map(f => ({
        level: f.level,
        type: f.type,
        elevation: f.elevation,
        height: f.height
      }))
    };
  }

  getParameters() {
    return this.building.parameters;
  }

  updateParameter(body) {
    if (!body.parameter || body.value === undefined) {
      throw new Error('Parameter name and value are required');
    }

    this.building.parameters[body.parameter] = body.value;
    this.building.recalculate();
    
    return {
      updated: body.parameter,
      newValue: body.value,
      cascadedCalculations: true
    };
  }

  listModules() {
    return Object.keys(this.building).filter(key => 
      this.building[key] && 
      typeof this.building[key] === 'object' && 
      !['parameters', 'floors', 'structural'].includes(key)
    );
  }

  runModule(body) {
    const moduleName = body.module;
    const module = this.building[moduleName];
    
    if (!module) {
      throw new Error(`Module ${moduleName} not found`);
    }

    const method = body.method || 'getReport';
    
    if (typeof module[method] !== 'function') {
      throw new Error(`Method ${method} not available on module ${moduleName}`);
    }

    return module[method](body.options || {});
  }

  getAllReports() {
    const reports = {};
    const reportModules = [
      'structural', 'facade', 'mep', 'fire', 'costEstimator', 
      'carbon', 'transportParking', 'accessibilityAudit', 
      'windComfort', 'riskAssessment', 'earthquakeSimulation',
      'evacuationModel'
    ];

    reportModules.forEach(module => {
      if (this.building[module] && this.building[module].getReport) {
        try {
          reports[module] = this.building[module].getReport();
        } catch (e) {
          reports[module] = { error: e.message };
        }
      }
    });

    return reports;
  }

  exportIFC() {
    return this.building.ifcExporter.export();
  }

  exportReports() {
    return {
      status: 'QUEUED',
      estimatedTime: 15,
      formats: ['PDF', 'XLSX', 'JSON', 'CSV']
    };
  }

  batchCalculation(body) {
    const results = [];
    const baseParameters = { ...this.building.parameters };

    body.parameters.forEach(paramSet => {
      Object.assign(this.building.parameters, paramSet);
      this.building.recalculate();
      
      results.push({
        parameters: { ...this.building.parameters },
        results: {
          totalHeight: this.building.totalHeight,
          grossFloorArea: this.building.grossFloorArea,
          totalCost: this.building.costEstimator?.generateFullEstimate().summary.totalProjectCost
        }
      });
    });

    this.building.parameters = baseParameters;
    this.building.recalculate();

    return results;
  }

  checkRateLimit() {
    const now = Date.now();
    if (now - this.rateLimits.windowStart > 60000) {
      this.rateLimits.windowStart = now;
      this.rateLimits.requestCount = 0;
    }
    
    this.rateLimits.requestCount++;
    return this.rateLimits.requestCount <= this.rateLimits.maxRequestsPerMinute;
  }

  createResponse(status, data) {
    return {
      statusCode: status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(data),
      timestamp: new Date().toISOString()
    };
  }

  getApiDocumentation() {
    return Object.entries(this.endpoints).map(([route, config]) => ({
      route,
      method: config.method,
      description: config.description
    }));
  }
}

export default RESTApiInterface;