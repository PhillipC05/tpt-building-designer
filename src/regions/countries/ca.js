import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'CA',
  name: "Canada",
  continent: 'North America',
  family: null,
  pricingFactor: ind(1.08),
  compliance: ind({
    codes: ["NBC 2020", "CSA", "NFCC"],
    requirements: {
      minDoorWidth: 0.85,
      maxStepRise: 0.18,
      minCorridorWidth: 1.1,
      minStairWidth: 1.1,
      maxTravelDistance: 25,
      minWindowRatio: 0.08,
      minVentRatio: 0.05,
      maxFacadeUValue: 2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 60,
      defaultMaxFAR: 5
    },
    states: {
      ON: {
        name: "Ontario",
        overrides: {
          defaultMaxHeight: 80
        }
      },
      BC: {
        name: "British Columbia",
        overrides: {
          seismicZone: 3
        }
      },
      QC: {
        name: "Quebec",
        overrides: {}
      }
    }
  }),
};
