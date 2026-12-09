/**
 * Tools the AI assistant can call to read the design and change its parameters.
 *
 * Tool definitions use the Anthropic tool-use format. runTool() is pure with
 * respect to the network: it only reads or updates the BuildingModel it is given.
 *
 * Parameter changes are validated, not clamped. An out-of-range value is rejected
 * with the allowed range, so the assistant has to ask or pick a valid value rather
 * than silently getting a different design.
 */

import { VALIDATION_RULES } from './BuildingModel.js';

export const TOOL_DEFINITIONS = [
  {
    name: 'get_building_summary',
    description: 'Get the current building parameters and headline results: height, gross floor area, total cost and embodied carbon.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'set_parameter',
    description: 'Change one building parameter. The whole design recalculates. Values outside the allowed range are rejected, not clamped.',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', enum: Object.keys(VALIDATION_RULES), description: 'Parameter name' },
        value: { type: 'number', description: 'New value' },
      },
      required: ['name', 'value'],
      additionalProperties: false,
    },
  },
];

function summary(building) {
  const parameters = Object.fromEntries(Object.keys(VALIDATION_RULES).map(k => [k, building.parameters[k]]));
  const result = {
    parameters,
    heightM: Math.round(building.totalHeight * 10) / 10,
    grossFloorAreaM2: Math.round(building.grossFloorArea),
    totalCost: Math.round(building.totalCost ?? 0),
  };
  const carbon = building.carbon?.calculateFullFootprint?.();
  if (carbon) result.embodiedCarbonTCO2e = Math.round(carbon.summary.totalEmbodiedCarbon / 1000);
  return result;
}

/**
 * @returns {{ ok: true, result: object } | { ok: false, error: string }}
 */
export function runTool(building, name, input = {}) {
  if (name === 'get_building_summary') {
    return { ok: true, result: summary(building) };
  }

  if (name === 'set_parameter') {
    const key = input?.name;
    const rule = VALIDATION_RULES[key];
    if (!rule) return { ok: false, error: `Unknown parameter "${key}"` };

    const value = input.value;
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { ok: false, error: `${key} must be a number` };
    }
    if (value < rule.min || value > rule.max) {
      return { ok: false, error: `${key} must be between ${rule.min} and ${rule.max}` };
    }

    building.updateParameter(key, value);
    return { ok: true, result: { updated: key, value: building.parameters[key] } };
  }

  return { ok: false, error: `Unknown tool "${name}"` };
}
