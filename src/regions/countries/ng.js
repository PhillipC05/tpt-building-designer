import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'NG',
  name: "Nigeria",
  continent: 'Africa',
  family: null,
  standards: ind({
    structural: "BS 8110",
    wind: "NIS 103",
    seismic: "No Standard",
    facade: "Generic",
    fire: "NFPA 101",
    accessibility: "Generic",
    energy: "Generic"
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [15, 38]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.05
  }),
  traits: ind({
    developingMarket: true
  }),
  pricingFactor: ind(0.64),
};
