/**
 * OpenAPI 3.0 description of the REST API under /api/v1.
 *
 * Enum values come from RequestValidation, so the spec cannot list a region or trade
 * that the server would reject. tests/PlatformFixes.test.js checks that every route
 * the server registers is documented here.
 */

import { REGION_CODES, BOQ_TRADE_CODES, TRADE_PACK_CODES, BUDGET_PRESETS } from './RequestValidation.js';

const json = (schema) => ({ 'application/json': { schema } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

const errorResponse = (description) => ({
  description,
  content: json(ref('Error')),
});

const parametersSchema = {
  type: 'object',
  description: 'Building parameters. Out-of-range numbers are clamped and reported in warnings; non-numeric values are rejected.',
  properties: {
    storeys: { type: 'integer', minimum: 1, maximum: 250, example: 30 },
    buildingWidth: { type: 'number', minimum: 5, maximum: 150, description: 'metres' },
    buildingDepth: { type: 'number', minimum: 5, maximum: 150, description: 'metres' },
    typicalFloorHeight: { type: 'number', description: 'metres' },
    groundFloorHeight: { type: 'number', description: 'metres' },
    coreRatio: { type: 'number', description: 'fraction of floor plate given to the core' },
    latitude: { type: 'number', minimum: -90, maximum: 90 },
    longitude: { type: 'number', minimum: -180, maximum: 180 },
    region: { type: 'string', enum: REGION_CODES, description: 'standards and pricing region' },
    pricingFactor: { type: 'number', minimum: 0.1, maximum: 10, description: 'optional user pricing multiplier' },
    rateOverrides: { type: 'object', description: 'optional user unit rates: { category: { code: rate } } that replace the reference rate for those items' },
  },
  additionalProperties: true,
};

/** Build the OpenAPI document. Pure: no I/O, so it can be called from the server or a test. */
export function buildOpenApiSpec({ version = '1.0.0' } = {}) {
  const body = (properties, required = []) => ({
    required: required.length ? required : undefined,
    content: json({ type: 'object', properties, additionalProperties: true }),
  });

  const success = (description, extra = {}) => ({
    description,
    content: json({ type: 'object', properties: { success: { type: 'boolean' }, ...extra } }),
  });

  const binary = (description, mime) => ({
    description,
    content: { [mime]: { schema: { type: 'string', format: 'binary' } } },
  });

  const paths = {
    '/health': {
      get: {
        summary: 'Server health check',
        operationId: 'health',
        responses: { 200: success('Server is running', { status: { type: 'string' } }) },
      },
    },
    '/trades': {
      get: {
        summary: 'List trade scopes used by the trade work packs',
        operationId: 'listTrades',
        responses: { 200: success('Trade definitions', { trades: { type: 'array', items: { type: 'object' } } }) },
      },
    },
    '/templates': {
      get: {
        summary: 'Typology templates: starting parameters for common building types',
        operationId: 'listTemplates',
        responses: { 200: success('Templates', { templates: { type: 'array', items: { type: 'object', properties: {
          id: { type: 'string' }, label: { type: 'string' }, description: { type: 'string' },
          region: { type: 'string' }, parameters: parametersSchema,
        } } } }) },
      },
    },
    '/generate': {
      post: {
        summary: 'Generate a building and return its headline figures',
        operationId: 'generate',
        requestBody: { required: true, ...body(parametersSchema.properties) },
        responses: {
          200: success('Design summary', { building: { type: 'object' } }),
          400: errorResponse('Invalid parameters'),
        },
      },
    },
    '/generate-trade-report': {
      post: {
        summary: 'Bill of quantities and cost for one trade',
        operationId: 'generateTradeReport',
        requestBody: { required: true, ...body({
          trade: { type: 'string', enum: BOQ_TRADE_CODES },
          parameters: parametersSchema,
        }, ['trade']) },
        responses: {
          200: success('Trade BoQ', { trade: { type: 'string' }, items: { type: 'integer' }, totalCost: { type: 'number' } }),
          400: errorResponse('Invalid trade, region or parameters'),
        },
      },
    },
    '/generate-trade-work-pack': {
      post: {
        summary: 'Work pack for one trade (scope, quantities, notes)',
        operationId: 'generateTradeWorkPack',
        requestBody: { required: true, ...body({
          trade: { type: 'string', enum: TRADE_PACK_CODES },
          parameters: parametersSchema,
        }, ['trade']) },
        responses: { 200: success('Work pack'), 400: errorResponse('Invalid trade or parameters') },
      },
    },
    '/export-trade-pdf': {
      post: {
        summary: 'PDF bill of quantities for a trade',
        operationId: 'exportTradePdf',
        requestBody: { required: true, ...body({
          trade: { type: 'string', maxLength: 80 },
          data: { type: 'object', description: 'the trade BoQ: { totalCost, items, boq: { lineItems[] } }' },
        }, ['data']) },
        responses: {
          200: binary('PDF document', 'application/pdf'),
          400: errorResponse('Missing or malformed bill of quantities'),
        },
      },
    },
    '/generate-tender-html': {
      post: {
        summary: 'Self-contained HTML tender package for one trade',
        operationId: 'generateTenderHtml',
        requestBody: { required: true, ...body({
          tradeCode: { type: 'string', enum: BOQ_TRADE_CODES },
          parameters: parametersSchema,
          projectMeta: { type: 'object', properties: {
            name: { type: 'string' }, address: { type: 'string' }, client: { type: 'string' },
            contact: { type: 'string' }, closingDate: { type: 'string' },
          } },
        }, ['tradeCode']) },
        responses: {
          200: binary('HTML tender package', 'text/html'),
          400: errorResponse('Invalid trade or parameters'),
        },
      },
    },
    '/parse-tender-return': {
      post: {
        summary: 'Read a subcontractor tender return and total it',
        operationId: 'parseTenderReturn',
        requestBody: { required: true, ...body({
          tenderReturnJSON: { oneOf: [{ type: 'string' }, { type: 'object' }], description: '.tenderreturn file contents' },
          parameters: parametersSchema,
        }, ['tenderReturnJSON']) },
        responses: {
          200: success('Parsed tender return', { totalPrice: { type: 'number' }, lineItems: { type: 'array', items: { type: 'object' } } }),
          400: errorResponse('Not a valid tender return'),
        },
      },
    },
    '/carbon-budget': {
      post: {
        summary: 'Embodied carbon against a budget',
        operationId: 'carbonBudget',
        requestBody: { required: true, ...body({
          parameters: parametersSchema,
          budgetTCO2e: { type: 'number', minimum: 0 },
          preset: { type: 'string', enum: BUDGET_PRESETS },
        }) },
        responses: { 200: success('Carbon status'), 400: errorResponse('Invalid budget or preset') },
      },
    },
    '/climate-scenarios': {
      post: {
        summary: 'Operational carbon under IPCC warming scenarios',
        operationId: 'climateScenarios',
        requestBody: { required: true, ...body({
          parameters: parametersSchema,
          designLifeYears: { type: 'integer', minimum: 1, maximum: 200 },
        }) },
        responses: { 200: success('Scenario table'), 400: errorResponse('Invalid parameters') },
      },
    },
    '/export-dxf': {
      post: {
        summary: 'DXF drawing of a floor plan or the site plan',
        operationId: 'exportDxf',
        requestBody: { required: true, ...body({
          type: { type: 'string', enum: ['floor', 'site'] },
          level: { type: 'integer', minimum: 0, description: 'storey number for floor plans' },
          parameters: parametersSchema,
        }, ['type']) },
        responses: { 200: binary('DXF R2000 drawing', 'application/dxf'), 400: errorResponse('Invalid request') },
      },
    },
    '/export-ifc': {
      post: {
        summary: 'IFC4 (STEP) model of the building. Coarse: geometry and entities are simplified',
        operationId: 'exportIfc',
        requestBody: { required: true, ...body({ parameters: parametersSchema }) },
        responses: { 200: binary('IFC4 STEP file', 'application/x-step'), 400: errorResponse('Invalid parameters') },
      },
    },
    '/gis-context': {
      post: {
        summary: 'Nearby buildings, amenities and streets from OpenStreetMap',
        description: 'Calls public OpenStreetMap services. Limited to 10 requests a minute per client.',
        operationId: 'gisContext',
        requestBody: { required: true, ...body({
          lat: { type: 'number', minimum: -90, maximum: 90 },
          lng: { type: 'number', minimum: -180, maximum: 180 },
          address: { type: 'string', maxLength: 200 },
          parameters: parametersSchema,
        }) },
        responses: {
          200: success('Site context'),
          400: errorResponse('Provide lat/lng or an address'),
          429: errorResponse('Map service busy or rate limit reached'),
          502: errorResponse('Map service error'),
          504: errorResponse('Map service timed out'),
        },
      },
    },
  };

  return {
    openapi: '3.0.3',
    info: {
      title: 'TPT Building Designer API',
      version,
      description: 'Parametric skyscraper design: building model, trade quantities, tender packs and exports. Stateless: every request sends its own parameters.',
    },
    servers: [{ url: '/api/v1' }],
    paths,
    components: {
      schemas: {
        Error: {
          type: 'object',
          properties: { success: { type: 'boolean', example: false }, error: { type: 'string' } },
        },
      },
    },
  };
}
