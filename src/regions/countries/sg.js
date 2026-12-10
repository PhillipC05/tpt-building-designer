import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'SG',
  name: "Singapore",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "SS CP 65",
    wind: "CP 65:1999",
    seismic: "Not Required",
    facade: "SS 533",
    fire: "SS CP 10",
    accessibility: "SS 473",
    energy: "BCA Green Mark"
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [22, 35]
  }),
  hazardDefaults: ind({
    wind: 1.6,
    seismic: 0
  }),
  pricingFactor: ind(1.48),
  compliance: ind({
    codes: ["BCA", "SS CP"],
    requirements: {
      minDoorWidth: 0.9,
      maxStepRise: 0.175,
      minCorridorWidth: 1.2,
      minStairWidth: 1.2,
      maxTravelDistance: 25,
      minWindowRatio: 0.1,
      minVentRatio: 0.06,
      maxFacadeUValue: 2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 280,
      defaultMaxFAR: 25
    },
    states: null
  }),
};
