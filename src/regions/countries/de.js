import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'DE',
  name: "Germany",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "DIN EN 1992-1-1 with DIN NA",
    wind: "DIN EN 1991-1-4 with NA",
    seismic: "DIN EN 1998-1 with NA",
    facade: "Not set",
    fire: "DIN 4102",
    accessibility: "DIN 18040",
    energy: "GEG",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://www.din.de/en/getting-involved/standards-committees/nabau/publications/wdc-beuth:din21:171219874/DEFAULT/quote",
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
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
