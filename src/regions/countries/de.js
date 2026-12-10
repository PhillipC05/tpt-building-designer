import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'DE',
  name: "Germany",
  continent: 'Europe',
  family: null,
  pricingFactor: ind(1.22),
  compliance: ind({
    codes: ["DIN 1055", "DIN 4108"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.17,
      minCorridorWidth: 1.25,
      minStairWidth: 1,
      maxTravelDistance: 35,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 1.2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 22,
      defaultMaxFAR: 3
    },
    states: {
      BY: {
        name: "Bavaria",
        overrides: {
          defaultMaxHeight: 15
        }
      },
      BE: {
        name: "Berlin",
        overrides: {
          defaultMaxHeight: 35
        }
      }
    }
  }),
};
