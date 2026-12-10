import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'UK',
  name: "United Kingdom",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "BS EN 1992-1-1 with UK National Annex",
    wind: "BS EN 1991-1-4 NA",
    seismic: "BS EN 1998-1 NA",
    facade: "BS 8210",
    fire: "BS 9999",
    accessibility: "BS 8300",
    energy: "Part L",
  }),
  standardSources: sourced({
    structural: "https://knowledge.bsigroup.com/products/uk-national-annex-to-eurocode-2-design-of-concrete-structures-general-rules-and-rules-for-buildings",
    wind: null,
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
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
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
