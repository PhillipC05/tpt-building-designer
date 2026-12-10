import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'IN',
  name: "India",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "IS 456:2000",
    wind: "IS 875 Part 3",
    seismic: "IS 1893 Part 1",
    facade: "IS 16700",
    fire: "IS 16413",
    accessibility: "IS 15593",
    energy: "ECBC 2017"
  }),
  loads: ind({
    live: 4,
    snow: 0.3,
    temperatureRange: [0, 45]
  }),
  hazardDefaults: ind({
    wind: 1.4,
    seismic: 0.4
  }),
  pricingFactor: ind(0.52),
};
