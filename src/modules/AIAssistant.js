/**
 * AI Assistant
 * Optional module — activates when at least one provider API key is configured.
 * Supports Anthropic (Claude), OpenRouter, and xAI/Grok.
 *
 * All API keys are stored in localStorage only — never sent to the TPT server.
 * Four modes: brief interpreter, compliance Q&A, report narrative writer, general chat.
 * General chat can also call tools (Anthropic only) to read the design and change parameters.
 */

import { TOOL_DEFINITIONS, runTool } from '../core/AssistantTools.js';

export default class AIAssistant {
  static PROVIDERS = {
    anthropic: {
      label: 'Anthropic (Claude)',
      endpoint: 'https://api.anthropic.com/v1/messages',
      defaultModel: 'claude-sonnet-4-6',
      models: ['claude-opus-4-7', 'claude-sonnet-4-6', 'claude-haiku-4-5-20251001'],
      authHeader: key => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' })
    },
    openrouter: {
      label: 'OpenRouter',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      defaultModel: 'anthropic/claude-sonnet-4-6',
      models: ['anthropic/claude-sonnet-4-6', 'openai/gpt-4o', 'meta-llama/llama-3.1-70b-instruct', 'mistralai/mistral-large'],
      authHeader: key => ({ 'Authorization': 'Bearer ' + key })
    },
    xai: {
      label: 'xAI / Grok',
      endpoint: 'https://api.x.ai/v1/chat/completions',
      defaultModel: 'grok-2',
      models: ['grok-2', 'grok-2-mini'],
      authHeader: key => ({ 'Authorization': 'Bearer ' + key })
    }
  };

  static STORAGE_KEY = 'tpt_ai_config';

  // Browser-only storage. Reading the Node global `localStorage` emits an
  // ExperimentalWarning on Node 22+, so only touch `window.localStorage`.
  static _storage() {
    return typeof window !== 'undefined' ? window.localStorage : null;
  }

  constructor(buildingModel) {
    this.building = buildingModel;
    this._config = this._loadConfig();
    this._history = []; // chat history for general mode
  }

  // ─── Configuration ────────────────────────────────────────────────────────

  _loadConfig() {
    try {
      return JSON.parse(AIAssistant._storage()?.getItem(AIAssistant.STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  saveConfig(provider, apiKey, model = null) {
    this._config[provider] = {
      apiKey,
      model: model || AIAssistant.PROVIDERS[provider]?.defaultModel
    };
    AIAssistant._storage()?.setItem(AIAssistant.STORAGE_KEY, JSON.stringify(this._config));
  }

  removeConfig(provider) {
    delete this._config[provider];
    AIAssistant._storage()?.setItem(AIAssistant.STORAGE_KEY, JSON.stringify(this._config));
  }

  get activeProvider() {
    // Use first configured provider in priority order
    for (const key of ['anthropic', 'openrouter', 'xai']) {
      if (this._config[key]?.apiKey) return key;
    }
    return null;
  }

  get isConfigured() {
    return this.activeProvider !== null;
  }

  getConfiguredProviders() {
    return Object.keys(this._config).filter(k => this._config[k]?.apiKey);
  }

  async testConnection(provider) {
    try {
      const result = await this._chat([{ role: 'user', content: 'Reply with the single word: connected' }], provider);
      return { ok: true, response: result };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  // ─── Core chat ────────────────────────────────────────────────────────────

  async _chat(messages, providerKey = null, systemPrompt = null) {
    const key = providerKey || this.activeProvider;
    if (!key) throw new Error('No AI provider configured. Add an API key in AI Settings.');

    const providerDef = AIAssistant.PROVIDERS[key];
    const cfg = this._config[key];
    if (!cfg?.apiKey) throw new Error(`No API key configured for ${providerDef?.label || key}`);

    const model = cfg.model || providerDef.defaultModel;
    const headers = {
      'Content-Type': 'application/json',
      ...providerDef.authHeader(cfg.apiKey)
    };

    let body;
    let response;

    if (key === 'anthropic') {
      body = {
        model,
        max_tokens: 2048,
        system: systemPrompt || 'You are an expert building design assistant for TPT Building Designer.',
        messages
      };
      response = await fetch(providerDef.endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(`Anthropic API error ${response.status}: ${err.error?.message || response.statusText}`);
      }
      const data = await response.json();
      return data.content?.[0]?.text || '';
    } else {
      // OpenAI-compatible format (OpenRouter, xAI)
      const allMessages = systemPrompt
        ? [{ role: 'system', content: systemPrompt }, ...messages]
        : messages;
      body = { model, max_tokens: 2048, messages: allMessages };
      response = await fetch(providerDef.endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(`API error ${response.status}: ${err.error?.message || response.statusText}`);
      }
      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';
    }
  }

  // ─── Mode: Brief Interpreter ──────────────────────────────────────────────

  async interpretBrief(briefText) {
    const system = `You are an expert building designer. Extract building parameters from a development brief and return ONLY valid JSON with this exact schema (no markdown, no explanation):
{
  "storeys": <integer 5-100>,
  "buildingWidth": <number 20-80, metres>,
  "buildingDepth": <number 20-80, metres>,
  "typicalFloorHeight": <number 3.2-5.0, metres>,
  "region": <ISO country code, e.g. "NZ", "AU", "US">,
  "notes": "<brief explanation of any assumptions made>"
}
If a value cannot be determined from the brief, use the default: storeys=30, buildingWidth=36, buildingDepth=36, typicalFloorHeight=3.9, region="NZ".`;

    const raw = await this._chat(
      [{ role: 'user', content: `Extract building parameters from this brief:\n\n${briefText}` }],
      null, system
    );

    try {
      const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const params = JSON.parse(cleaned);
      return { ok: true, params, raw };
    } catch {
      return { ok: false, error: 'Could not parse AI response as JSON', raw };
    }
  }

  // ─── Mode: Compliance Q&A ─────────────────────────────────────────────────

  async askCompliance(question, complianceReport = null) {
    const report = complianceReport || this.building.compliance?.runFullComplianceCheck?.();
    const context = report
      ? `Compliance score: ${report.complianceScore}%. Violations: ${JSON.stringify(report.violations || []).substring(0, 800)}`
      : 'No compliance report available.';

    const system = `You are a building code compliance expert specialising in NZ Building Code (NZBC), NZS standards, and international equivalents. Answer concisely and accurately. When suggesting fixes, be specific about which parameter or design element to change.`;

    return this._chat([
      { role: 'user', content: `Project compliance context:\n${context}\n\nQuestion: ${question}` }
    ], null, system);
  }

  // ─── Mode: Report Narrative Writer ───────────────────────────────────────

  async writeReportNarrative(section, data = null) {
    const sections = {
      executive: 'executive summary',
      structural: 'structural engineering rationale',
      sustainability: 'sustainability and carbon commentary',
      cost: 'cost estimate narrative',
      compliance: 'compliance summary'
    };

    const sectionName = sections[section] || section;
    const buildingContext = this._buildingContext();

    const system = `You are a professional building consultant writing formal project report content. Write in third person, professional Australian/NZ English. Be concise — 2-4 paragraphs maximum. Do not use bullet points. Do not start with "The building" twice in a row.`;

    const context = data ? `\n\nData:\n${JSON.stringify(data).substring(0, 1000)}` : '';

    return this._chat([
      { role: 'user', content: `Write a ${sectionName} for this building project report.\n\nBuilding: ${buildingContext}${context}` }
    ], null, system);
  }

  // ─── Mode: General Chat ───────────────────────────────────────────────────

  async chat(userMessage) {
    this._history.push({ role: 'user', content: userMessage });

    const system = `You are an expert assistant for TPT Building Designer software. Current building context:\n${this._buildingContext()}\n\nHelp the user understand their building design, outputs, code requirements, and how to use the tool. Be concise and practical.`;

    const response = await this._chat(this._history.slice(-10), null, system); // last 10 turns
    this._history.push({ role: 'assistant', content: response });
    return response;
  }

  /**
   * General chat where the assistant may read the design and change parameters.
   * Anthropic only; other providers get a plain reply with no changes.
   * Changes are applied as they happen, so a failure partway through leaves the
   * parameters changed so far.
   *
   * @returns {Promise<{ text: string, changes: { name: string, value: number }[] }>}
   */
  async chatWithTools(userMessage, { maxSteps = 5 } = {}) {
    if (this.activeProvider !== 'anthropic') {
      return { text: await this.chat(userMessage), changes: [] };
    }

    const cfg = this._config.anthropic;
    const providerDef = AIAssistant.PROVIDERS.anthropic;
    const model = cfg.model || providerDef.defaultModel;
    const system = `You are an expert assistant for TPT Building Designer software. Current building context:\n${this._buildingContext()}\n\n` +
      'You can read the design and change its parameters with tools. Only change a parameter when the user asks for it, ' +
      'and say what you changed. Be concise and practical.';

    const messages = [...this._history.slice(-10), { role: 'user', content: userMessage }];
    const changes = [];

    for (let step = 0; step < maxSteps; step++) {
      const response = await fetch(providerDef.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...providerDef.authHeader(cfg.apiKey) },
        body: JSON.stringify({ model, max_tokens: 2048, system, messages, tools: TOOL_DEFINITIONS }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(`Anthropic API error ${response.status}: ${err.error?.message || response.statusText}`);
      }
      const data = await response.json();
      const blocks = data.content ?? [];

      if (data.stop_reason !== 'tool_use') {
        const text = blocks.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
        this._history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: text });
        return { text, changes };
      }

      messages.push({ role: 'assistant', content: blocks });
      const results = blocks.filter(b => b.type === 'tool_use').map(block => {
        const outcome = runTool(this.building, block.name, block.input);
        if (outcome.ok && block.name === 'set_parameter') {
          changes.push({ name: outcome.result.updated, value: outcome.result.value });
        }
        return {
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(outcome.ok ? outcome.result : { error: outcome.error }),
          is_error: !outcome.ok,
        };
      });
      messages.push({ role: 'user', content: results });
    }

    throw new Error(`The assistant did not finish within ${maxSteps} steps`);
  }

  clearHistory() {
    this._history = [];
  }

  // ─── Building context builder ─────────────────────────────────────────────

  _buildingContext() {
    const b = this.building;
    const parts = [
      `${b.parameters.storeys} storeys`,
      `${b.parameters.buildingWidth}m × ${b.parameters.buildingDepth}m`,
      `H = ${b.totalHeight?.toFixed(1)}m`,
      `GFA = ${Math.round(b.grossFloorArea / 1000)}k m²`
    ];

    const compliance = b.compliance?.runFullComplianceCheck?.();
    if (compliance) parts.push(`Compliance: ${compliance.complianceScore}% (${compliance.summary?.violations || 0} violations)`);

    const carbon = b.carbon?.calculateFullFootprint?.();
    if (carbon) parts.push(`Carbon: ${Math.round(carbon.summary?.totalEmbodiedCarbon / 1000)}t CO₂e embodied`);

    return parts.join(' | ');
  }
}
