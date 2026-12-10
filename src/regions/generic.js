import { ind } from './provenance.js';

/**
 * Neutral baseline that every region layers on top of. It makes no claim about any country.
 *
 * The groups below are PLACEHOLDERS so that a region without its own data can still run: ISO standard
 * names, round-number loads, and a moderate hazard. They are not a country's requirements and not a site's
 * hazard. Everything inherited from here is reported with origin "generic", and the UI and CLI say so.
 */
export default {
  code: 'GEN',
  name: 'Generic (not set)',
  continent: null,
  family: null,
  standards: ind({
    structural: 'ISO 19338',
    wind: 'ISO 4354',
    seismic: 'ISO 3010',
    facade: 'Not set',
    fire: 'ISO 834',
    accessibility: 'ISO 21542',
    energy: 'ISO 52000-1',
  }),
  loads: ind({ live: 3.0, snow: 0, temperatureRange: [0, 35] }),
  hazardDefaults: ind({ wind: 1.0, seismic: 0.15 }),
  pricingFactor: ind(1),
};
