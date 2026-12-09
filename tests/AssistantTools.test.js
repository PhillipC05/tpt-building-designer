/**
 * AI assistant tools and the tool-use loop. The provider is replaced with a
 * scripted fake, so these tests never call a real API.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';
import { runTool, TOOL_DEFINITIONS } from '../src/core/AssistantTools.js';
import AIAssistant from '../src/modules/AIAssistant.js';

const makeBuilding = () => new BuildingModel({ storeys: 20, buildingWidth: 30, buildingDepth: 30 });

describe('assistant tools', () => {
  it('exposes the two tools with Anthropic-style schemas', () => {
    expect(TOOL_DEFINITIONS.map(t => t.name)).toEqual(['get_building_summary', 'set_parameter']);
    const setParam = TOOL_DEFINITIONS.find(t => t.name === 'set_parameter');
    expect(setParam.input_schema.required).toEqual(['name', 'value']);
    expect(setParam.input_schema.properties.name.enum).toContain('storeys');
  });

  it('summarises the design', () => {
    const outcome = runTool(makeBuilding(), 'get_building_summary');
    expect(outcome.ok).toBe(true);
    expect(outcome.result.parameters.storeys).toBe(20);
    expect(outcome.result.heightM).toBeGreaterThan(0);
  });

  it('applies a valid parameter change and recalculates', () => {
    const b = makeBuilding();
    const outcome = runTool(b, 'set_parameter', { name: 'storeys', value: 30 });
    expect(outcome).toEqual({ ok: true, result: { updated: 'storeys', value: 30 } });
    expect(b.parameters.storeys).toBe(30);
  });

  it.each([
    [{ name: 'storeys', value: 9999 }, /must be between 1 and 250/],
    [{ name: 'storeys', value: 'tall' }, /must be a number/],
    [{ name: 'storeys', value: NaN }, /must be a number/],
    [{ name: 'notAParameter', value: 1 }, /Unknown parameter/],
  ])('rejects %j without changing the design', (input, message) => {
    const b = makeBuilding();
    const outcome = runTool(b, 'set_parameter', input);
    expect(outcome.ok).toBe(false);
    expect(outcome.error).toMatch(message);
    expect(b.parameters.storeys).toBe(20);
  });

  it('rejects unknown tools', () => {
    expect(runTool(makeBuilding(), 'delete_everything')).toMatchObject({ ok: false });
  });
});

describe('AIAssistant.chatWithTools', () => {
  let calls;
  let script;

  const reply = (body) => ({ ok: true, status: 200, json: async () => body });

  beforeEach(() => {
    calls = [];
    script = [];
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      calls.push(JSON.parse(init.body));
      return reply(script.shift());
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const withKey = (provider = 'anthropic') => {
    const assistant = new AIAssistant(makeBuilding());
    assistant.saveConfig(provider, 'test-key');
    return assistant;
  };

  it('runs a tool, feeds the result back, and returns the final answer', async () => {
    const assistant = withKey();
    script.push(
      {
        stop_reason: 'tool_use',
        content: [
          { type: 'text', text: 'I will raise the height.' },
          { type: 'tool_use', id: 'tool-1', name: 'set_parameter', input: { name: 'storeys', value: 30 } },
        ],
      },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'The tower now has 30 storeys.' }] },
    );

    const outcome = await assistant.chatWithTools('Make it 30 storeys');

    expect(outcome.text).toBe('The tower now has 30 storeys.');
    expect(outcome.changes).toEqual([{ name: 'storeys', value: 30 }]);
    expect(assistant.building.parameters.storeys).toBe(30);

    // The second request must carry the tool result back, tied to the tool_use id
    const followUp = calls[1].messages.at(-1);
    expect(followUp.role).toBe('user');
    expect(followUp.content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 'tool-1', is_error: false });

    // Tools are offered on every request
    expect(calls[0].tools.map(t => t.name)).toEqual(['get_building_summary', 'set_parameter']);
  });

  it('reports a rejected change to the model as an error result and keeps the design', async () => {
    const assistant = withKey();
    script.push(
      {
        stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: 'tool-2', name: 'set_parameter', input: { name: 'storeys', value: 9999 } }],
      },
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'That is above the 250-storey limit.' }] },
    );

    const outcome = await assistant.chatWithTools('Make it 9999 storeys');

    expect(outcome.changes).toEqual([]);
    expect(assistant.building.parameters.storeys).toBe(20);
    expect(calls[1].messages.at(-1).content[0]).toMatchObject({ tool_use_id: 'tool-2', is_error: true });
  });

  it('stops after maxSteps when the model keeps asking for tools', async () => {
    const assistant = withKey();
    for (let i = 0; i < 3; i++) {
      script.push({
        stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: `t${i}`, name: 'get_building_summary', input: {} }],
      });
    }
    await expect(assistant.chatWithTools('loop', { maxSteps: 3 })).rejects.toThrow(/did not finish within 3 steps/);
  });

  it('falls back to plain chat for providers without tool support', async () => {
    const assistant = withKey('openrouter');
    script.push({ choices: [{ message: { content: 'plain reply' } }] });

    const outcome = await assistant.chatWithTools('hello');

    expect(outcome).toEqual({ text: 'plain reply', changes: [] });
    expect(calls[0].tools).toBeUndefined();
  });
});
