import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'ZA',
  name: "South Africa",
  continent: 'Africa',
  family: null,
  standards: ind({
    structural: "SANS 10100",
    wind: "SANS 10160-3",
    seismic: "SANS 10160-4",
    facade: "SANS 204",
    fire: "SANS 10400",
    accessibility: "SANS 10400-S",
    energy: "SANS 204"
  }),
  loads: ind({
    live: 3,
    snow: 0.1,
    temperatureRange: [0, 40]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.15
  }),
  pricingFactor: ind(0.85),
};
