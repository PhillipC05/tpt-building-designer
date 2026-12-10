/**
 * TPT Building Designer Web Server
 * Serves GUI frontend and provides calculation API
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ValidationError, optionalObject, oneOf, optionalNumber,
  REGION_CODES, BOQ_TRADE_CODES, TRADE_PACK_CODES, BUDGET_PRESETS,
} from './src/core/RequestValidation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3737;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/src', express.static('src'));
app.use('/dist', express.static('public/dist'));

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
async function withRegion(region, fn, pricingFactor = null) {
  const { default: materialsRegistry } = await import('./src/core/MaterialsRegistry.js');
  const previous = materialsRegistry.pricingRegion;
  const previousOverride = materialsRegistry.pricingFactorOverride;
  if (region) materialsRegistry.setRegion(region);
  materialsRegistry.pricingFactorOverride = pricingFactor;
  try {
    return fn(materialsRegistry);
  } finally {
    materialsRegistry.setRegion(previous);
    materialsRegistry.pricingFactorOverride = previousOverride;
  }
}

// Load building generation API
v1.post('/generate', async (req, res) => {
  try {
    // Dynamically import building model
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    
    const parameters = optionalObject(req.body, 'body');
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

    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    
    const building = buildModel(BuildingModel, parameters);

    // Generate trade specific BOQ under the selected region pricing
    const tradeBoq = await withRegion(parameters.region, reg => reg.generateTradeSpecificBOQ(building, trade), pricingFactor);
    
    res.json({
      success: true,
      trade,
      boq: tradeBoq,
      items: tradeBoq.lineItems.length,
      totalCost: tradeBoq.lineItems.reduce((sum, i) => sum + i.totalCost, 0)
    });
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message, stack: error.stack });
  }
});

// Trade Work Packs endpoint
v1.post('/generate-trade-work-pack', async (req, res) => {
  try {
    const body = optionalObject(req.body, 'body');
    const parameters = optionalObject(body.parameters, 'parameters');
    const trade = oneOf(body.trade, 'trade', TRADE_PACK_CODES, { required: true });

    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { TradePackGenerator } = await import('./src/output/TradePackGenerator.js');
    
    const building = buildModel(BuildingModel, parameters);

    const packGenerator = new TradePackGenerator(building);
    const workPack = packGenerator.generatePack(trade);
    
    res.json({
      success: true,
      ...workPack
    });
    
  } catch (error) {
    console.error(error);
    res.status(errorStatus(error)).json({ success: false, error: error.message, stack: error.stack });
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
    const { trade, data } = req.body;
    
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
    page.drawText(`Total Cost: $${data.totalCost.toLocaleString()}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: helveticaBoldFont,
    });
    yPosition -= 15;
    
    page.drawText(`Number of Items: ${data.items}`, {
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
    for (const item of data.boq.lineItems) {
      if (yPosition < 70) {
        // Create new page if we run out of space
        page = pdfDoc.addPage([612, 792]);
        yPosition = page.getSize().height - 50;
      }
      
      page.drawText(sanitizeText(item.description).substring(0, 40), { x: 50, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(item.quantity.toString(), { x: 300, y: yPosition, size: 8, font: helveticaFont });
      page.drawText(item.unit, { x: 380, y: yPosition, size: 8, font: helveticaFont });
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
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: SubcontractorTenderEngine } = await import('./src/modules/SubcontractorTenderEngine.js');

    const building = buildModel(BuildingModel, parameters);
    const engine = new SubcontractorTenderEngine(building);
    const html = await withRegion(parameters?.region, () => engine.generateTenderHTML(tradeCode, projectMeta || {}), pricingFactor);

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
    const { parameters, tenderReturnJSON } = req.body;
    const { BuildingModel } = await import('./src/core/BuildingModel.js');
    const { default: SubcontractorTenderEngine } = await import('./src/modules/SubcontractorTenderEngine.js');

    const building = buildModel(BuildingModel, parameters);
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

// ── GIS context ────────────────────────────────────────────────────────────
v1.post('/gis-context', async (req, res) => {
  try {
    const { parameters, lat, lng, address } = optionalObject(req.body, 'body');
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
    res.status(errorStatus(error)).json({ success: false, error: error.message });
  }
});

// Mount v1 API — canonical path is /api/v1/...
app.use('/api/v1', v1);

// Backward-compat: /api/... redirects to /api/v1/...
app.use('/api', (req, res, next) => {
  if (!req.path.startsWith('/v1')) {
    return res.redirect(307, `/api/v1${req.path}`);
  }
  next();
});

app.listen(PORT, () => {
  console.log(`\n✅ TPT Building Designer Web Server running`);
  console.log(`   Local:   http://localhost:${PORT}\n`);
  console.log(`   API:     http://localhost:${PORT}/api/v1/health`);
  console.log(`   Open this address in your browser to use the GUI`);
});
