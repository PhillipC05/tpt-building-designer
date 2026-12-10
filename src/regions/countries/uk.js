import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'UK',
  name: "United Kingdom",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "BS 8110",
    wind: "BS EN 1991-1-4 NA",
    seismic: "BS EN 1998-1 NA",
    facade: "BS 8210",
    fire: "BS 9999",
    accessibility: "BS 8300",
    energy: "Part L"
  }),
  loads: ind({
    live: 2.5,
    snow: 0.7,
    temperatureRange: [-10, 30]
  }),
  hazardDefaults: ind({
    wind: 1.3,
    seismic: 0.05
  }),
  pricingFactor: ind(1.34),
  compliance: ind({
    codes: ["BS EN", "Approved Documents", "Building Regulations"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.17,
      minCorridorWidth: 1,
      minStairWidth: 1,
      maxTravelDistance: 25,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 1.6,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 30,
      defaultMaxFAR: 3
    },
    states: null
  }),
};
