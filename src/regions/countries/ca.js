import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'CA',
  name: "Canada",
  continent: 'North America',
  family: null,
  standards: ind({
    structural: "CSA A23.3 (via NBC 2020 Part 4)",
    wind: "NBC 2020 Part 4",
    seismic: "NBC 2020 Part 4",
    facade: "Not set",
    fire: "NBC 2020 Part 3",
    accessibility: "CSA B651",
    energy: "NECB 2020",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://nrc.canada.ca/en/certifications-evaluations-standards/codes-canada/codes-canada-publications/national-building-code-canada-2020",
    seismic: "https://nrc.canada.ca/en/certifications-evaluations-standards/codes-canada/codes-canada-publications/national-building-code-canada-2020",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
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
