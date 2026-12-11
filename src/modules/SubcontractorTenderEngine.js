/**
 * Subcontractor Tender Engine
 *
 * Generates self-contained HTML tender packages that subcontractors open in
 * their browser, fill in their rates, and export as .tenderreturn JSON files.
 * Subcontractors can also save/load their rates as portable .subprofile files.
 *
 * Main app imports .tenderreturn files and produces a comparison table.
 */

import materialsRegistry from '../core/MaterialsRegistry.js';

// JSON for embedding inside a <script> block: no raw < > & or line separators, so the
// value cannot close the script element
function scriptJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// Escape user-supplied text before it is placed in HTML
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default class SubcontractorTenderEngine {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  // ─── HTML tender package ──────────────────────────────────────────────────

  generateTenderHTML(tradeCode, projectMeta = {}) {
    const boq = materialsRegistry.generateTradeSpecificBOQ(this.building, tradeCode);
    const lineItems = boq?.lineItems || [];

    const project = {
      name: projectMeta.name || 'TPT Building Project',
      address: projectMeta.address || 'Auckland CBD, New Zealand',
      client: projectMeta.client || 'TPT Development',
      issueDate: new Date().toLocaleDateString('en-NZ'),
      closingDate: projectMeta.closingDate || '',
      contact: projectMeta.contact || '',
      tradeCode,
      tradeName: this._tradeName(tradeCode)
    };

    // Escaped for embedding in a <script> block: no raw < > & or line separators
    const itemsJson = scriptJson(lineItems.map(item => ({
      code: this._itemCode(item),
      description: item.item || item.description || '',
      unit: item.unit || 'item',
      qty: Math.round(item.quantity || item.qty || 0)
    })));

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Tender Package — ${escapeHtml(project.tradeName)} — ${escapeHtml(project.name)}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; color: #1a1a1a; background: #f5f5f5; }
  .header { background: #1e3a5f; color: white; padding: 24px 32px; }
  .header h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  .header .subtitle { opacity: 0.8; font-size: 13px; }
  .header .badge { display: inline-block; background: #f59e0b; color: #1a1a1a; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 3px; margin-top: 8px; letter-spacing: 0.05em; }
  .container { max-width: 1100px; margin: 0 auto; padding: 24px 16px; }
  .section { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 20px; overflow: hidden; }
  .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; padding: 14px 20px; border-bottom: 1px solid #f0f0f0; background: #fafafa; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 20px; }
  .field label { display: block; font-size: 12px; color: #6b7280; margin-bottom: 4px; font-weight: 500; }
  .field input { width: 100%; border: 1px solid #d1d5db; border-radius: 5px; padding: 8px 10px; font-size: 14px; }
  .field input:focus { outline: none; border-color: #1e3a5f; box-shadow: 0 0 0 3px rgba(30,58,95,0.1); }
  .profile-bar { display: flex; gap: 10px; align-items: center; padding: 14px 20px; background: #eff6ff; border-bottom: 1px solid #dbeafe; flex-wrap: wrap; }
  .profile-bar span { font-size: 13px; color: #1e40af; font-weight: 500; flex: 1; min-width: 160px; }
  .btn { padding: 8px 16px; border: none; border-radius: 5px; font-size: 13px; font-weight: 600; cursor: pointer; transition: opacity 0.15s; }
  .btn:hover { opacity: 0.85; }
  .btn-blue { background: #1e3a5f; color: white; }
  .btn-green { background: #059669; color: white; }
  .btn-amber { background: #d97706; color: white; }
  .btn-outline { background: white; color: #374151; border: 1px solid #d1d5db; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #f9fafb; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; padding: 10px 12px; text-align: left; border-bottom: 2px solid #e5e7eb; }
  thead th.right { text-align: right; }
  tbody tr:nth-child(even) { background: #fafafa; }
  tbody td { padding: 9px 12px; border-bottom: 1px solid #f0f0f0; vertical-align: middle; }
  .qty { text-align: right; font-weight: 500; }
  .unit { color: #6b7280; font-size: 12px; }
  .rate-input { width: 100px; border: 1px solid #d1d5db; border-radius: 4px; padding: 5px 8px; text-align: right; font-size: 14px; }
  .rate-input:focus { outline: none; border-color: #1e3a5f; }
  .total-cell { text-align: right; font-weight: 600; color: #1a1a1a; }
  .totals-row td { background: #f0f4ff; font-weight: 700; border-top: 2px solid #1e3a5f; }
  .totals-row .total-cell { font-size: 16px; color: #1e3a5f; }
  .export-bar { display: flex; gap: 12px; align-items: center; padding: 20px; flex-wrap: wrap; }
  .export-bar .grand-total { font-size: 18px; font-weight: 700; color: #1e3a5f; flex: 1; }
  .hint { font-size: 12px; color: #9ca3af; padding: 0 20px 16px; }
  #toast { position: fixed; bottom: 24px; right: 24px; background: #1e3a5f; color: white; padding: 12px 20px; border-radius: 6px; font-size: 13px; font-weight: 600; transform: translateY(100px); opacity: 0; transition: all 0.3s; z-index: 999; }
  #toast.show { transform: translateY(0); opacity: 1; }
  @media (max-width: 600px) { .grid-2 { grid-template-columns: 1fr; } .rate-input { width: 80px; } }
</style>
</head>
<body>
<div class="header">
  <h1>${escapeHtml(project.tradeName)} — Tender Package</h1>
  <div class="subtitle">${escapeHtml(project.name)} &nbsp;·&nbsp; ${escapeHtml(project.address)}</div>
  <div class="subtitle">Client: ${escapeHtml(project.client)} &nbsp;·&nbsp; Issued: ${escapeHtml(project.issueDate)}${project.closingDate ? ' &nbsp;·&nbsp; Closing: ' + escapeHtml(project.closingDate) : ''}</div>
  <div class="badge">PRELIMINARY — QUANTITIES PRE-FILLED BY PROJECT TEAM</div>
</div>

<div class="container">

  <div class="section">
    <div class="section-title">Your Company Details</div>
    <div class="profile-bar">
      <span>Load your saved rate profile to pre-fill all rates instantly</span>
      <button class="btn btn-outline" onclick="loadProfile()">📂 Load Profile (.subprofile)</button>
      <button class="btn btn-outline" onclick="saveProfile()">💾 Save Profile</button>
    </div>
    <div class="grid-2">
      <div class="field"><label>Company Name *</label><input id="company" type="text" placeholder="e.g. Acme Construction Ltd" /></div>
      <div class="field"><label>Contact Name *</label><input id="contact" type="text" placeholder="e.g. John Smith" /></div>
      <div class="field"><label>Email *</label><input id="email" type="email" placeholder="john@company.co.nz" /></div>
      <div class="field"><label>Phone</label><input id="phone" type="tel" placeholder="021 123 4567" /></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Bill of Quantities — Enter Your Rates (excl. GST)</div>
    <table id="boq-table">
      <thead>
        <tr>
          <th style="width:80px">Code</th>
          <th>Description</th>
          <th class="right" style="width:90px">Qty</th>
          <th style="width:60px">Unit</th>
          <th class="right" style="width:120px">Rate ($/unit)</th>
          <th class="right" style="width:130px">Total ($)</th>
        </tr>
      </thead>
      <tbody id="boq-body"></tbody>
      <tfoot>
        <tr class="totals-row">
          <td colspan="5" style="text-align:right; padding: 12px 16px; font-weight:700;">SUBTOTAL (excl. GST)</td>
          <td class="total-cell" id="grand-total-cell" style="padding:12px 16px;">$0.00</td>
        </tr>
      </tfoot>
    </table>
    <p class="hint">Rates are per unit as shown. Leave blank for items you cannot price — the project team will note these.</p>
  </div>

  <div class="section">
    <div class="export-bar">
      <div class="grand-total">Total: <span id="grand-total-display">$0.00</span></div>
      <button class="btn btn-amber" onclick="saveProfile()">💾 Save Rate Profile</button>
      <button class="btn btn-green" onclick="exportTenderReturn()">📤 Export Tender Return</button>
    </div>
  </div>

</div>

<div id="toast"></div>

<input type="file" id="profile-loader" accept=".subprofile,.json" style="display:none" onchange="onProfileLoaded(event)" />

<script>
const TRADE_CODE = ${scriptJson(tradeCode)};
const PROJECT_NAME = ${scriptJson(project.name)};
const ITEMS = ${itemsJson};

function fmt(n) {
  return n == null || isNaN(n) ? '' : '$' + Number(n).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildTable() {
  const tbody = document.getElementById('boq-body');
  tbody.innerHTML = '';
  ITEMS.forEach((item, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="unit">' + item.code + '</td>' +
      '<td>' + item.description + '</td>' +
      '<td class="qty">' + item.qty.toLocaleString() + '</td>' +
      '<td class="unit">' + item.unit + '</td>' +
      '<td style="text-align:right"><input class="rate-input" id="rate_' + i + '" type="number" min="0" step="0.01" placeholder="0.00" oninput="updateTotals()" /></td>' +
      '<td class="total-cell" id="total_' + i + '">—</td>';
    tbody.appendChild(tr);
  });
}

function updateTotals() {
  let grand = 0;
  ITEMS.forEach((item, i) => {
    const rateEl = document.getElementById('rate_' + i);
    const totalEl = document.getElementById('total_' + i);
    const rate = parseFloat(rateEl.value);
    if (!isNaN(rate) && rate > 0) {
      const total = rate * item.qty;
      totalEl.textContent = fmt(total);
      grand += total;
    } else {
      totalEl.textContent = '—';
    }
  });
  const s = grand > 0 ? fmt(grand) : '$0.00';
  document.getElementById('grand-total-cell').textContent = s;
  document.getElementById('grand-total-display').textContent = s;
}

function getFormData() {
  return {
    company: document.getElementById('company').value.trim(),
    contact: document.getElementById('contact').value.trim(),
    email: document.getElementById('email').value.trim(),
    phone: document.getElementById('phone').value.trim()
  };
}

function getRates() {
  const rates = {};
  ITEMS.forEach((item, i) => {
    const v = parseFloat(document.getElementById('rate_' + i).value);
    if (!isNaN(v) && v > 0) rates[item.code] = v;
  });
  return rates;
}

function saveProfile() {
  const form = getFormData();
  if (!form.company) { toast('Enter your company name first'); return; }
  const profile = {
    version: '1.0',
    company: form.company,
    trade: TRADE_CODE,
    contact: form.contact,
    email: form.email,
    phone: form.phone,
    rates: getRates()
  };
  download(form.company.replace(/[^a-z0-9]/gi, '_') + '_' + TRADE_CODE + '.subprofile', JSON.stringify(profile, null, 2));
  toast('Profile saved');
}

function loadProfile() {
  document.getElementById('profile-loader').click();
}

function onProfileLoaded(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const profile = JSON.parse(e.target.result);
      if (profile.company) document.getElementById('company').value = profile.company;
      if (profile.contact) document.getElementById('contact').value = profile.contact;
      if (profile.email) document.getElementById('email').value = profile.email;
      if (profile.phone) document.getElementById('phone').value = profile.phone;
      if (profile.rates) {
        ITEMS.forEach((item, i) => {
          const r = profile.rates[item.code];
          if (r != null) document.getElementById('rate_' + i).value = r;
        });
      }
      updateTotals();
      toast('Profile loaded — rates pre-filled');
    } catch {
      toast('Could not read profile file');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function exportTenderReturn() {
  const form = getFormData();
  if (!form.company) { toast('Enter your company name before exporting'); return; }
  const rates = getRates();
  let grandTotal = 0;
  const lineItems = ITEMS.map((item, i) => {
    const rate = rates[item.code] || null;
    const total = rate != null ? Math.round(rate * item.qty * 100) / 100 : null;
    if (total != null) grandTotal += total;
    return { code: item.code, description: item.description, unit: item.unit, qty: item.qty, rate, total };
  });
  const ret = {
    version: '1.0',
    projectName: PROJECT_NAME,
    trade: TRADE_CODE,
    company: form.company,
    contact: form.contact,
    email: form.email,
    phone: form.phone,
    submittedAt: new Date().toISOString(),
    lineItems,
    totalPrice: Math.round(grandTotal * 100) / 100
  };
  download(form.company.replace(/[^a-z0-9]/gi, '_') + '_' + TRADE_CODE + '.tenderreturn', JSON.stringify(ret, null, 2));
  toast('Tender return exported — send this file to the project team');
}

function download(filename, text) {
  const a = document.createElement('a');
  a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(text);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3000);
}

buildTable();
</script>
</body>
</html>`;
  }

  // ─── Parse & compare returned tenders ────────────────────────────────────

  parseTenderReturn(jsonString) {
    const data = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
    const totalPrice = data.lineItems.reduce((sum, item) => {
      const total = item.total ?? 0;
      if (typeof total !== 'number' || !Number.isFinite(total)) {
        throw new TypeError(`line item ${item.code ?? '(no code)'} total must be a number`);
      }
      return sum + total;
    }, 0);
    return {
      trade: data.trade,
      projectName: data.projectName,
      company: data.company,
      contact: data.contact,
      email: data.email,
      submittedAt: data.submittedAt,
      lineItems: data.lineItems,
      totalPrice: Math.round(totalPrice * 100) / 100
    };
  }

  compareTenderReturns(returns) {
    // returns is an array of parsed tenderreturn objects
    if (!returns || returns.length === 0) return { subs: [], items: [], summary: [] };

    // Collect all item codes across all returns
    const allCodes = new Set();
    returns.forEach(r => r.lineItems.forEach(i => allCodes.add(i.code)));

    const items = Array.from(allCodes).map(code => {
      const row = { code, description: '', qty: 0, unit: '', rates: {}, totals: {} };
      returns.forEach(r => {
        const item = r.lineItems.find(i => i.code === code);
        if (item) {
          row.description = row.description || item.description;
          row.qty = row.qty || item.qty;
          row.unit = row.unit || item.unit;
          row.rates[r.company] = item.rate;
          row.totals[r.company] = item.total;
        }
      });

      // Find lowest rate
      const validRates = Object.entries(row.rates).filter(([, v]) => v != null);
      if (validRates.length > 0) {
        const minRate = Math.min(...validRates.map(([, v]) => v));
        row.lowestRateBy = validRates.find(([, v]) => v === minRate)?.[0];
      }
      return row;
    });

    const summary = returns.map(r => ({
      company: r.company,
      contact: r.contact,
      email: r.email,
      totalPrice: r.totalPrice,
      itemsPriced: r.lineItems.filter(i => i.rate != null).length,
      totalItems: r.lineItems.length
    })).sort((a, b) => a.totalPrice - b.totalPrice);

    return {
      subs: returns.map(r => r.company),
      items,
      summary,
      lowestTender: summary[0] || null
    };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  _tradeName(code) {
    const names = {
      STRUCTURAL: 'Concrete Structure', GROUNDWORKS: 'Groundworks & Foundations',
      STEEL: 'Structural Steel', FACADE: 'Building Envelope',
      MECHANICAL: 'Mechanical Services', ELECTRICAL: 'Electrical Services',
      PLUMBING: 'Hydraulic Services', FINISHES: 'Internal Finishes',
      FIRE: 'Fire Protection', LIFTS: 'Vertical Transportation',
      ROOFING: 'Roofing', SITEWORKS: 'Site Works'
    };
    return names[code] || code;
  }

  _itemCode(item) {
    // Generate a stable short code from item description
    const base = (item.item || item.description || 'item').toLowerCase()
      .replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, '_').substring(0, 24);
    return base;
  }
}
