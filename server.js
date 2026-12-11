/**
 * TPT Building Designer Web Server
 * Serves GUI frontend and provides calculation API
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, readdirSync } from 'fs';
import {
  ValidationError, optionalObject, oneOf, optionalNumber,
  REGION_CODES, BOQ_TRADE_CODES, TRADE_PACK_CODES, BUDGET_PRESETS,
} from './src/core/RequestValidation.js';
import { buildOpenApiSpec } from './src/core/OpenApiSpec.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Port: --port <n> (npm run web -- --port 4000) takes precedence over the PORT variable
function resolvePort() {
  const flag = process.argv.indexOf('--port');
  const raw = flag !== -1 ? process.argv[flag + 1] : process.env.PORT;
  if (raw === undefined || raw === '') return 3737;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`Invalid port "${raw}": use a whole number from 1 to 65535`);
    process.exit(1);
  }
  return port;
}
const PORT = resolvePort();
// Bind to loopback by default; set HOST=0.0.0.0 to expose on the network deliberately
const HOST = process.env.HOST || '127.0.0.1';
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Only same-origin pages and local tools may call the API from a browser
app.use(cors({ origin: (origin, cb) => cb(null, !origin || LOCAL_ORIGIN.test(origin)) }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
// The GUI imports ES modules from /src, so it stays served
app.use('/src', express.static(path.join(__dirname, 'src')));
app.use('/dist', express.static(path.join(__dirname, 'public', 'dist')));
// Browser copies of the libraries the GUI imports, served from node_modules so it works offline
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three')));
app.use('/vendor/pdf-lib', express.static(path.join(__dirname, 'node_modules', 'pdf-lib', 'dist')));
app.use('/vendor/uuid', express.static(path.join(__dirname, 'node_modules', 'uuid', 'dist', 'esm-browser')));

// Free text from requests: a string of bounded length, or absent
function boundedText(value, name, max) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new ValidationError(`${name} must be a string`);
  if (value.length > max) throw new ValidationError(`${name} must be at most ${max} characters`);
  return value;
}

// Simple fixed-window limiter for routes that call rate-limited public services
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    const entry = hits.get(key) || { start: now, count: 0 };
    if (now - entry.start > windowMs) { entry.start = now; entry.count = 0; }
    entry.count += 1;
    hits.set(key, entry);
    if (hits.size > 1000) hits.clear();
    if (entry.count > max) {
      return res.status(429).json({ success: false, error: 'Too many requests, try again shortly' });
    }
    next();
  };
}

// ── API v1 router ─────────────────────────────────────────────────────────
const v1 = express.Router();

// Client-input errors map to HTTP 400 instead of 500
const errorStatus = error => (error instanceof ValidationError ? 400 : 500);

// Build a BuildingModel, rejecting non-numeric parameters (range clamps stay as warnings)
function buildModel(BuildingModel, parameters) {
  const building = new BuildingModel(parameters || {});
  const typeErrors = building.getValidationWarnings().filter(w => /must be a number$/.test(w));
  if (typeErrors.length) throw new ValidationError(typeErrors.join('; '));
  return building;
}

// Run a synchronous materials operation under a region, then restore the previous region
// so one request's pricing region cannot leak into the next request.
// `pricingFactor` is an optional user-set factor that replaces the region's for this call only.
// `rateOverrides` are user unit rates ({ category: { code: rate } }) for this call only.
async function withRegion(region, fn, { pricingFactor = null, rateOverrides = null } = {}) {
  const { default: materialsRegistry } = await import('./src/core/MaterialsRegistry.js');
  const previous = materialsRegistry.pricingRegion;
  const previousOverride = materialsRegistry.pricingFactorOverride;
  const previousRates = materialsRegistry.rateOverrides;
  if (region) materialsRegistry.setRegion(region);
  materialsRegistry.pricingFactorOverride = pricingFactor;
  materialsRegistry.setRateOverrides(rateOverrides ?? {});
  try {
    return fn(materialsRegistry);
  } finally {
    materialsRegistry.setRegion(previous);
    materialsRegistry.pricingFactorOverride = previousOverride;
    materialsRegistry.setRateOverrides(previousRates);
  }
}

// Validate a request's `rateOverrides`. Returns the cleaned rates, or null when none were sent.
async function parseRateOverrides(value) {
  if (value === undefined || value === null) return null;
  const { default: materialsRegistry } = await import('./src/core/MaterialsRegistry.js');
  const { rates, errors } = materialsRegistry.validateRateOverrides(value);
  if (errors.length) throw new ValidationError(`parameters.rateOverrides: ${errors.join('; ')}`);
  return rates;
}

// Load building generation API
v1.post('/generate', async (req, res) => {
  try {
    // Dynamically import building model
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    
    const parameters = optionalObject(req.body, 'body');
    oneOf(parameters.region, 'region', REGION_CODES);
    const building = buildModel(BuildingModel, parameters);

    // Return full design
    res.json({
      success: true,
      building: {
        totalHeight: building.totalHeight,
        grossFloorArea: building.grossFloorArea,
        totalWeight: building.totalWeight,
        totalCost: building.totalCost,
        facadeArea: building.facadeArea,
        netLettableArea: building.netLettableArea,
        warnings: building.getValidationWarnings(),
        floors: building.floors.length
      }
    });
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

v1.get('/health', (req, res) => {
  res.json({ status: 'running', version: '1.0.0' });
});

// Trade report generation endpoint
v1.post('/generate-trade-report', async (req, res) => {
  try {
    const body = optionalObject(req.body, 'body');
    const parameters = optionalObject(body.parameters, 'parameters');
    const trade = oneOf(body.trade, 'trade', BOQ_TRADE_CODES, { required: true });
    oneOf(parameters.region, 'parameters.region', REGION_CODES);
    const pricingFactor = optionalNumber(parameters.pricingFactor, 'parameters.pricingFactor', { min: 0.1, max: 10 }) ?? null;
    const rateOverrides = await parseRateOverrides(parameters.rateOverrides);

    const { BuildingModel } = await import('./src/core/BuildingModel.js');

    const building = buildModel(BuildingModel, parameters);

    // Generate trade specific BOQ under the selected region pricing
    const tradeBoq = await withRegion(parameters.region, reg => reg.generateTradeSpecificBOQ(building, trade), { pricingFactor, rateOverrides });
    
    res.json({
      success: true,
      trade,
      boq: tradeBoq,
      items: tradeBoq.lineItems.length,
      totalCost: tradeBoq.lineItems.reduce((sum, i) => sum + i.totalCost, 0)
    });
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// Trade Work Packs endpoint
v1.post('/generate-trade-work-pack', async (req, res) => {
  try {
    const body = optionalObject(req.body, 'body');
    const parameters = optionalObject(body.parameters, 'parameters');
    const trade = oneOf(body.trade, 'trade', TRADE_PACK_CODES, { required: true });
    oneOf(parameters.region, 'parameters.region', REGION_CODES);
    const pricingFactor = optionalNumber(parameters.pricingFactor, 'parameters.pricingFactor', { min: 0.1, max: 10 }) ?? null;
    const rateOverrides = await parseRateOverrides(parameters.rateOverrides);

    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { TradePackGenerator } = await import('./src/output/TradePackGenerator.js');

    const building = buildModel(BuildingModel, parameters);

    const workPack = await withRegion(parameters.region, () => {
      const packGenerator = new TradePackGenerator(building);
      return packGenerator.generatePack(trade);
    }, { pricingFactor, rateOverrides });
    
    res.json({
      success: true,
      ...workPack
    });
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// Get all available trades list
v1.get('/trades', async (req, res) => {
  try {
    const { TradePackGenerator } = await import('./src/output/TradePackGenerator.js');
    
    // Create temp instance just to get trade definitions
    const tempGenerator = new TradePackGenerator({});
    const trades = tempGenerator.defineTradeScopes();
    
    res.json({
      success: true,
      trades: Object.entries(trades).map(([code, data]) => ({
        code,
        ...data
      }))
    });
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// Export trade pack PDF
v1.post('/export-trade-pdf', async (req, res) => {
  try {
    const body = optionalObject(req.body, 'body');
    const trade = boundedText(body.trade, 'trade', 80) || 'Trade';
    const data = optionalObject(body.data, 'data');
    if (!Array.isArray(data.boq?.lineItems)) throw new ValidationError('data.boq.lineItems must be an array');
    const lineItems = data.boq.lineItems;
    const itemCount = optionalNumber(data.items, 'data.items', { min: 0, integer: true }) ?? lineItems.length;
    const totalCost = optionalNumber(data.totalCost, 'data.totalCost', { min: 0 })
      ?? lineItems.reduce((sum, i) => sum + (Number(i?.totalCost) || 0), 0);
    lineItems.forEach((item, index) => {
      if (!item || typeof item !== 'object') throw new ValidationError(`data.boq.lineItems[${index}] must be an object`);
      for (const field of ['quantity', 'unitCost', 'totalCost']) {
        if (typeof item[field] !== 'number' || !Number.isFinite(item[field])) {
          throw new ValidationError(`data.boq.lineItems[${index}].${field} must be a number`);
        }
      }
    });

    // Import PDF library
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    
    // Create new PDF document
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([612, 792]); // Letter size
    
    // Load standard fonts
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    // Transliterate text to WinAnsi-safe ASCII for standard PDF fonts.
    // Common Unicode symbols and emoji are substituted with readable ASCII equivalents
    // rather than silently stripped.
    const sanitizeText = (text) => {
      if (!text || typeof text !== 'string') return '';

      const transliterations = {
        // Typographic punctuation
        '‘': "'", '’': "'", '“': '"', '”': '"',
        '–': '-', '—': '--', '…': '...', '·': '.',
        // Math / units
        '²': '2', '³': '3', '°': 'deg', '±': '+/-',
        '×': 'x', '÷': '/', '≈': '~', '≠': '!=',
        '≤': '<=', '≥': '>=', '√': 'sqrt', 'π': 'pi',
        // Currency
        '€': 'EUR', '£': 'GBP', '¥': 'JPY',
        // Arrows / indicators
        '↑': '^', '↓': 'v', '←': '<', '→': '>',
        '✔': '[ok]', '✘': '[x]', '•': '*', '●': '*',
        // Status / severity emoji commonly used in reports
        '🔴': '[HIGH]', '🟡': '[MED]', '🟢': '[LOW]',
        '✅': '[PASS]', '❌': '[FAIL]', '⚠': '[WARN]',
        'ℹ': '[INFO]', '\u{1F4CB}': '[DOC]', '\u{1F3D7}': '[BLDG]',
      };

      let result = text;
      for (const [unicode, ascii] of Object.entries(transliterations)) {
        result = result.split(unicode).join(ascii);
      }

      // Replace remaining non-ASCII emoji and symbols with bracketed Unicode code point
      // eslint-disable-next-line no-control-regex -- deliberately matches every non-ASCII character
      result = result.replace(/[^\x00-\x7E]/gu, (ch) => {
        const code = ch.codePointAt(0).toString(16).toUpperCase();
        return `[U+${code}]`;
      });

      return result.trim();
    };
    
    const { width, height } = page.getSize();
    let yPosition = height - 50;
    
    // Add header
    page.drawText('TPT Building Designer', {
      x: 50,
      y: yPosition,
      size: 18,
      font: helveticaBoldFont,
      color: rgb(0.2, 0.2, 0.6),
    });
    yPosition -= 30;
    
    page.drawText(`${sanitizeText(trade)} Trade Pack`, {
      x: 50,
      y: yPosition,
      size: 14,
      font: helveticaBoldFont,
    });
    yPosition -= 20;
    
    page.drawText(`Generated: ${new Date().toLocaleString()}`, {
      x: 50,
      y: yPosition,
      size: 10,
      font: helveticaFont,
      color: rgb(0.4, 0.4, 0.4),
    });
    yPosition -= 30;
    
    // Summary information
    page.drawText(`Total Cost: $${totalCost.toLocaleString()}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: helveticaBoldFont,
    });
    yPosition -= 15;
    
    page.drawText(`Number of Items: ${itemCount}`, {
      x: 50,
      y: yPosition,
      size: 11,
      font: helveticaFont,
    });
    yPosition -= 30;
    
    // Table header
    page.drawText('BILL OF QUANTITIES', {
      x: 50,
      y: yPosition,
      size: 12,
      font: helveticaBoldFont,
    });
    yPosition -= 20;
    
    // Table headers
    const headerY = yPosition;
    page.drawText('Item', { x: 50, y: headerY, size: 9, font: helveticaBoldFont });
    page.drawText('Quantity', { x: 300, y: headerY, size: 9, font: helveticaBoldFont });
    page.drawText('Unit', { x: 380, y: headerY, size: 9, font: helveticaBoldFont });
    page.drawText('Unit Cost', { x: 440, y: headerY, size: 9, font: helveticaBoldFont });
    page.drawText('Total', { x: 530, y: headerY, size: 9, font: helveticaBoldFont });
    
    yPosition -= 15;
    page.drawLine({
      start: { x: 50, y: yPosition },
      end: { x: width - 50, y: yPosition },
      thickness: 1,
      color: rgb(0.7, 0.7, 0.7),
    });
    yPosition -= 15;
    
    // Add line items
    for (const item of lineItems) {
      if (yPosition < 70) {
        // Create new page if we run out of space
        page = pdfDoc.addPage([612, 792]);
        yPosition = page.getSize().height - 50;
      }
      
      page.drawText(sanitizeText(item.description).substring(0, 40), { x: 50, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(item.quantity.toString(), { x: 300, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(sanitizeText(item.unit), { x: 380, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(`$${item.unitCost.toLocaleString()}`, { x: 440, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(`$${item.totalCost.toLocaleString()}`, { x: 530, y: yPosition, size: 8, font: helveticaFont });
      
      yPosition -= 14;
    }
    
    // Footer
    yPosition -= 20;
    page.drawLine({
      start: { x: 50, y: yPosition },
      end: { x: width - 50, y: yPosition },
      thickness: 1,
      color: rgb(0.7, 0.7, 0.7),
    });
    yPosition -= 20;
    
    page.drawText('Report generated automatically by TPT Building Designer', {
      x: 50,
      y: yPosition,
      size: 8,
      font: helveticaFont,
      color: rgb(0.5, 0.5, 0.5),
    });
    
    // Generate PDF bytes
    const pdfBytes = await pdfDoc.save();
    
    // Return as PDF document
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizeText(trade).replace(/[^a-z0-9]/gi, '_')}_Trade_Pack.pdf"`);
    res.send(Buffer.from(pdfBytes));
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── Generate tender HTML package ──────────────────────────────────────────
v1.post('/generate-tender-html', async (req, res) => {
  try {
    const { parameters, tradeCode, projectMeta } = optionalObject(req.body, 'body');
    oneOf(tradeCode, 'tradeCode', BOQ_TRADE_CODES, { required: true });
    oneOf(parameters?.region, 'parameters.region', REGION_CODES);
    const pricingFactor = optionalNumber(parameters?.pricingFactor, 'parameters.pricingFactor', { min: 0.1, max: 10 }) ?? null;
    const rateOverrides = await parseRateOverrides(parameters?.rateOverrides);
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: SubcontractorTenderEngine } = await import('./src/modules/SubcontractorTenderEngine.js');

    const building = buildModel(BuildingModel, parameters);
    const engine = new SubcontractorTenderEngine(building);
    const html = await withRegion(parameters?.region, () => engine.generateTenderHTML(tradeCode, projectMeta || {}), { pricingFactor, rateOverrides });

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="tender_${tradeCode}.html"`);
    res.send(html);
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── Parse + compare tender returns ────────────────────────────────────────
v1.post('/parse-tender-return', async (req, res) => {
  try {
    const { parameters, tenderReturnJSON } = optionalObject(req.body, 'body');
    if (typeof tenderReturnJSON !== 'string' && (tenderReturnJSON === null || typeof tenderReturnJSON !== 'object')) {
      throw new ValidationError('tenderReturnJSON must be a JSON string or object');
    }
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: SubcontractorTenderEngine } = await import('./src/modules/SubcontractorTenderEngine.js');

    const building = buildModel(BuildingModel, optionalObject(parameters, 'parameters'));
    const engine = new SubcontractorTenderEngine(building);
    let parsed;
    try {
      parsed = engine.parseTenderReturn(tenderReturnJSON);
    } catch (parseError) {
      if (parseError instanceof SyntaxError || parseError instanceof TypeError) {
        throw new ValidationError(`tenderReturnJSON is not a valid tender return: ${parseError.message}`);
      }
      throw parseError;
    }

    res.json({ success: true, ...parsed });
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── Carbon budget status ───────────────────────────────────────────────────
v1.post('/carbon-budget', async (req, res) => {
  try {
    const { parameters, budgetTCO2e, preset } = optionalObject(req.body, 'body');
    optionalNumber(budgetTCO2e, 'budgetTCO2e', { min: 0 });
    oneOf(preset, 'preset', BUDGET_PRESETS);
    oneOf(parameters?.region, 'parameters.region', REGION_CODES);
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: CarbonFootprintCalculator } = await import('./src/modules/CarbonFootprintCalculator.js');
    const { default: CarbonBudgetMonitor } = await import('./src/modules/CarbonBudgetMonitor.js');
    const { StructuralEngine } = await import('./src/modules/StructuralEngine.js');
    const { FacadeDesigner } = await import('./src/modules/FacadeDesigner.js');

    const building = buildModel(BuildingModel, parameters);
    building.structural = new StructuralEngine(building);
    building.facade = new FacadeDesigner(building);
    building.carbon = new CarbonFootprintCalculator(building);

    const monitor = new CarbonBudgetMonitor(building);
    if (budgetTCO2e) monitor.setBudget(budgetTCO2e);
    else if (preset) monitor.setBudgetFromPreset(preset);

    res.json({ success: true, ...monitor.getStatus() });
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── Climate scenarios ──────────────────────────────────────────────────────
v1.post('/climate-scenarios', async (req, res) => {
  try {
    const { parameters, designLifeYears } = optionalObject(req.body, 'body');
    optionalNumber(designLifeYears, 'designLifeYears', { min: 1, max: 200, integer: true });
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: ClimateScenarioModeller } = await import('./src/modules/ClimateScenarioModeller.js');

    const building = buildModel(BuildingModel, parameters);
    const modeller = new ClimateScenarioModeller(building);
    const report = modeller.getReportTable(designLifeYears || 100);

    res.json({ success: true, ...report });
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── DXF export ─────────────────────────────────────────────────────────────
v1.post('/export-dxf', async (req, res) => {
  try {
    const { parameters, type, level } = optionalObject(req.body, 'body');
    oneOf(type, 'type', ['floor', 'site']);
    oneOf(parameters?.region, 'parameters.region', REGION_CODES);
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: DXFExporter } = await import('./src/modules/DXFExporter.js');

    const building = buildModel(BuildingModel, parameters);
    optionalNumber(level, 'level', { min: 0, max: building.parameters.storeys, integer: true });
    const exporter = new DXFExporter(building);
    const dxf = type === 'site' ? exporter.exportSitePlan() : exporter.exportFloorPlan(level || 1);

    res.setHeader('Content-Type', 'application/dxf');
    res.setHeader('Content-Disposition', `attachment; filename="${type === 'site' ? 'site_plan' : 'floor_plan_L' + (level || 1)}.dxf"`);
    res.send(dxf);
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── IFC export (IFC4 STEP; coarse, see IFCExporter) ───────────────────────
v1.post('/export-ifc', async (req, res) => {
  try {
    const { parameters } = optionalObject(req.body, 'body');
    oneOf(parameters?.region, 'parameters.region', REGION_CODES);
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { IFCExporter } = await import('./src/modules/IFCExporter.js');

    const building = buildModel(BuildingModel, parameters);
    const ifc = new IFCExporter(building).generateIFC();

    res.setHeader('Content-Type', 'application/x-step');
    res.setHeader('Content-Disposition', 'attachment; filename="building.ifc"');
    res.send(ifc);
  } catch (error) {
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// ── Typology templates (examples/templates/*.json, labels in index.json) ──
v1.get('/templates', async (req, res) => {
  try {
    const dir = path.join(__dirname, 'examples', 'templates');
    const labels = JSON.parse(readFileSync(path.join(dir, 'index.json'), 'utf8'));
    const templates = readdirSync(dir)
      .filter(f => f.endsWith('.json') && f !== 'index.json')
      .sort()
      .map(file => {
        const id = file.replace(/\.json$/, '');
        const { region, ...parameters } = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
        return {
          id,
          label: labels[id]?.label ?? id,
          description: labels[id]?.description ?? '',
          region,
          parameters,
        };
      });
    res.json({ success: true, templates });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Templates could not be read' });
  }
});

// ── OpenAPI description of this API ────────────────────────────────────────
v1.get('/openapi.json', (req, res) => {
  res.json(buildOpenApiSpec({ version: '1.0.0' }));
});

// ── GIS context ────────────────────────────────────────────────────────────
// Each call makes several requests to public OpenStreetMap services, so it is limited per client
v1.post('/gis-context', rateLimit({ windowMs: 60_000, max: 10 }), async (req, res) => {
  try {
    const { parameters, lat, lng } = optionalObject(req.body, 'body');
    const address = boundedText(req.body?.address, 'address', 200).trim();
    const latitude = optionalNumber(lat, 'lat', { min: -90, max: 90 });
    const longitude = optionalNumber(lng, 'lng', { min: -180, max: 180 });
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: GISContextLoader } = await import('./src/modules/GISContextLoader.js');

    const building = buildModel(BuildingModel, parameters);
    const gis = new GISContextLoader(building);

    let context;
    if (latitude !== undefined && longitude !== undefined) {
      context = await gis.loadSiteContextByCoords(latitude, longitude);
    } else if (address) {
      context = await gis.loadSiteContext(address);
    } else {
      return res.status(400).json({ success: false, error: 'Provide lat/lng or address' });
    }

    res.json({ success: true, ...context });
  } catch (error) {
    res.status(error.upstreamStatus || errorStatus(error)).json({ success: false, error: error.message });
  }
});

// Mount v1 API — canonical path is /api/v1/...
app.use('/api/v1', v1);

// Backward-compat: /api/... redirects to /api/v1/...
app.use('/api', (req, res, next) => {
  if (!req.path.startsWith('/v1')) {
    // req.url keeps the query string, so /api/x?a=1 becomes /api/v1/x?a=1
    return res.redirect(307, `/api/v1${req.url}`);
  }
  next();
});

// JSON errors for anything that reaches the error stage (bad JSON, oversize body, unexpected failures)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.type === 'entity.parse.failed' || err.type === 'entity.too.large' ? err.status : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    error: status >= 500 ? 'Internal server error' : err.message,
  });
});

app.listen(PORT, HOST, () => {
  console.log(`\n✅ TPT Building Designer Web Server running`);
  console.log(`   Local:   http://localhost:${PORT}\n`);
  console.log(`   API:     http://localhost:${PORT}/api/v1/health`);
  console.log(`   Open this address in your browser to use the GUI`);
});
