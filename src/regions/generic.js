import { ind } from './provenance.js';

/**
 * Neutral baseline that every region layers on top of. It makes no claim about any country: groups with
 * no sensible worldwide default are left out, so checks report missing data instead of applying another
 * country's numbers. The pricing factor is the reference level (1.0) that other regions scale from.
 */
export default {
  code: 'GEN',
  name: 'Generic (not set)',
  continent: null,
  family: null,
  pricingFactor: ind(1),
};
