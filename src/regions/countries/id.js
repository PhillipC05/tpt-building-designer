import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'ID',
  name: "Indonesia",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "SNI 03-1726",
    wind: "SNI 03-1732",
    seismic: "SNI 1726-2019",
    facade: "Generic",
    fire: "SNI 03-1741",
    accessibility: "Generic",
    energy: "SNI 03-6462"
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [20, 35]
  }),
  hazardDefaults: ind({
    wind: 1.3,
    seismic: 0.5
  }),
  traits: ind({
    developingMarket: true
  }),
};
