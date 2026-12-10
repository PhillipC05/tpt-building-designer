import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'NZ',
  name: "New Zealand",
  continent: 'Oceania',
  family: null,
  standards: ind({
    structural: "NZS 3101:2006",
    wind: "NZS 1170.2:2011",
    seismic: "NZS 1170.5:2004",
    facade: "NZS 4211:2006",
    fire: "NZS 4512:2019",
    accessibility: "NZS 4121:2001",
    energy: "NZS 4218:2009"
  }),
  loads: ind({
    live: 3.5,
    snow: 0.6,
    temperatureRange: [-5, 35]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.4
  }),
  pricingFactor: ind(1),
  // Setbacks match CodeComplianceChecker's NZ defaults. They are not checked against any district plan.
  siteDefaults: ind({ heightLimitM: null, setbacks: { front: 8, side: 5, rear: 6 }, parcelWidthM: null, parcelDepthM: null }),
  compliance: ind({
    codes: ["NZS 4121", "NZS 1170", "NZBC"],
    requirements: {
      minDoorWidth: 0.85,
      maxStepRise: 0.18,
      minCorridorWidth: 1.2,
      minStairWidth: 1.1,
      maxTravelDistance: 25,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 60,
      defaultMaxFAR: 5
    },
    states: null
  }),
};
