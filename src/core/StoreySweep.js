/**
 * Storey sweep: build the design at each storey count in a range and compare
 * the designs on intensity measures with the Pareto front marked.
 *
 * Totals (cost, carbon) always rise with the number of storeys, so no design
 * dominates another on totals. Per-square-metre figures do vary, and they are
 * what makes the front informative: a design is on the front when no other
 * storey count has lower cost per m², lower carbon per m² and more lettable area.
 *
 * Each point is a full design built by createSkyscraper(), so the numbers match
 * what the report prints for the same parameters.
 */

import { createSkyscraper } from '../index.js';
import materialsRegistry from './MaterialsRegistry.js';
import { paretoFront } from './ParetoFront.js';

export const SWEEP_OBJECTIVES = [
  { key: 'costPerM2', sense: 'min' },
  { key: 'carbonPerM2', sense: 'min' },
  { key: 'lettableArea', sense: 'max' },
];

/**
 * @param {object} options
 * @param {number} options.from - first storey count
 * @param {number} options.to - last storey count (inclusive)
 * @param {number} [options.step=1]
 * @param {object} [options.parameters] - other building parameters held constant
 * @param {string} [options.region='NZ']
 * @returns {object[]} one row per storey count, each with `onFront`
 */
export function sweepStoreys({ from, to, step = 1, parameters = {}, region = 'NZ' }) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || !Number.isInteger(step)) {
    throw new Error('from, to and step must be whole numbers');
  }
  if (from < 1 || to > 250 || from > to || step < 1) {
    throw new Error('sweep range must satisfy 1 <= from <= to <= 250 and step >= 1');
  }

  const rows = [];
  for (let storeys = from; storeys <= to; storeys += step) {
    const building = createSkyscraper({ parameters: { ...parameters, storeys }, region });
    materialsRegistry.setRegion(region);
    const boq = materialsRegistry.generateBOQ(building);
    const carbon = building.carbon.calculateFullFootprint();
    const lettableArea = building.netLettableArea;
    rows.push({
      storeys,
      height: Math.round(building.totalHeight * 10) / 10,
      lettableArea: Math.round(lettableArea),
      cost: Math.round(boq.summary.totalCost),
      carbon: Math.round(carbon.summary.totalEmbodiedCarbon),
      // Unrounded intensities drive the dominance test, so near-ties are not created by rounding
      costPerM2: boq.summary.totalCost / lettableArea,
      carbonPerM2: carbon.summary.totalEmbodiedCarbon / lettableArea,
    });
  }
  return paretoFront(rows, SWEEP_OBJECTIVES);
}
