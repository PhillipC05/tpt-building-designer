import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'US',
  name: "United States",
  continent: 'North America',
  family: null,
  standards: ind({
    structural: "ACI 318-19",
    wind: "ASCE 7-22",
    seismic: "ASCE 7-22",
    facade: "ASTM E283",
    fire: "NFPA 101",
    accessibility: "ADA 2010",
    energy: "ASHRAE 90.1",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://www.asce.org/publications-and-news/codes-and-standards/asce-sei-7-22",
    seismic: "https://www.asce.org/publications-and-news/codes-and-standards/asce-sei-7-22",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  hazardDefaults: ind({
    wind: 1.4,
    seismic: 0.3
  }),
  // Live load: office, IBC 2024 Table 1607.1 (50 psf), sourced below. Snow and temperature are the seeded values, indicative only: ground snow is site-specific (ASCE 7 maps).
  loads: ind({ live: 2.4, snow: 1.2, temperatureRange: [-20, 40] }),
  pricingFactor: ind(0.92),
  compliance: ind({
    codes: ["IBC 2021", "ADA", "NFPA"],
    requirements: {
      minDoorWidth: 0.81,
      maxStepRise: 0.18,
      minCorridorWidth: 1.22,
      minStairWidth: 1.12,
      maxTravelDistance: 30,
      minWindowRatio: 0.08,
      minVentRatio: 0.04,
      maxFacadeUValue: 3,
      toiletOccupantRatio: 40,
      defaultMaxHeight: 100,
      defaultMaxFAR: 10
    },
    states: {
      CA: {
        name: "California",
        overrides: {
          maxFacadeUValue: 1.8,
          seismicZone: 4
        }
      },
      NY: {
        name: "New York",
        overrides: {
          defaultMaxHeight: 300,
          defaultMaxFAR: 15
        }
      },
      TX: {
        name: "Texas",
        overrides: {
          windLoadRequired: true
        }
      },
      FL: {
        name: "Florida",
        overrides: {
          hurricaneRatingRequired: true
        }
      },
      IL: {
        name: "Illinois",
        overrides: {}
      },
      PA: {
        name: "Pennsylvania",
        overrides: {}
      },
      OH: {
        name: "Ohio",
        overrides: {}
      },
      GA: {
        name: "Georgia",
        overrides: {}
      },
      NC: {
        name: "North Carolina",
        overrides: {}
      },
      MI: {
        name: "Michigan",
        overrides: {}
      }
    }
  }),
  valueSources: sourced({ 'loads.live': 'https://www.iccsafe.org/wp-content/uploads/2024-IBC-Structural.pdf', 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
