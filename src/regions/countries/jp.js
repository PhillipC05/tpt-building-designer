import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'JP',
  name: "Japan",
  continent: 'Asia',
  family: null,
  pricingFactor: ind(1.37),
  compliance: ind({
    codes: ["JIS", "Building Standards Law"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.18,
      minCorridorWidth: 1.2,
      minStairWidth: 1.2,
      maxTravelDistance: 20,
      minWindowRatio: 0.15,
      minVentRatio: 0.06,
      maxFacadeUValue: 1.6,
      toiletOccupantRatio: 40,
      defaultMaxHeight: 45,
      defaultMaxFAR: 8
    },
    states: null
  }),
};
