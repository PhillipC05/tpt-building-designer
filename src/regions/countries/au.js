import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'AU',
  name: "Australia",
  continent: 'Oceania',
  family: null,
  standards: ind({
    structural: "AS 3600:2018",
    wind: "AS 1170.2:2021",
    seismic: "AS 1170.4:2007",
    facade: "AS 4284:2008",
    fire: "AS 3745:2010",
    accessibility: "AS 1428.1:2009",
    energy: "NCC Volume J"
  }),
  loads: ind({
    live: 3,
    snow: 0.4,
    temperatureRange: [0, 45]
  }),
  hazardDefaults: ind({
    wind: 1,
    seismic: 0.12
  }),
  pricingFactor: ind(1.12),
  compliance: ind({
    codes: ["AS 1428", "AS 1170", "BCA"],
    requirements: {
      minDoorWidth: 0.85,
      maxStepRise: 0.19,
      minCorridorWidth: 1,
      minStairWidth: 1,
      maxTravelDistance: 30,
      minWindowRatio: 0.08,
      minVentRatio: 0.05,
      maxFacadeUValue: 2.8,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 45,
      defaultMaxFAR: 4
    },
    states: {
      NSW: {
        name: "New South Wales",
        overrides: {
          maxTravelDistance: 25,
          defaultMaxHeight: 55
        }
      },
      VIC: {
        name: "Victoria",
        overrides: {
          minCorridorWidth: 1.2,
          defaultMaxHeight: 38
        }
      },
      QLD: {
        name: "Queensland",
        overrides: {
          maxFacadeUValue: 3.2,
          cycloneRatingRequired: true
        }
      },
      WA: {
        name: "Western Australia",
        overrides: {
          defaultMaxHeight: 70
        }
      },
      SA: {
        name: "South Australia",
        overrides: {}
      },
      TAS: {
        name: "Tasmania",
        overrides: {}
      },
      ACT: {
        name: "Australian Capital Territory",
        overrides: {}
      },
      NT: {
        name: "Northern Territory",
        overrides: {}
      }
    }
  }),
};
