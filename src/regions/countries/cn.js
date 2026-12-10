import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'CN',
  name: "China",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "GB 50010-2015",
    wind: "GB 50009-2012",
    seismic: "GB 50011-2010",
    facade: "GB 50210",
    fire: "GB 50016-2014",
    accessibility: "GB 50763-2012",
    energy: "GB 50189-2015",
  }),
  standardSources: sourced({
    structural: null,
    wind: null,
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  loads: ind({
    live: 2,
    snow: 0.5,
    temperatureRange: [-30, 40]
  }),
  hazardDefaults: ind({
    wind: 1.3,
    seismic: 0.35
  }),
  pricingFactor: ind(0.58),
  compliance: ind({
    codes: ["GB 50009", "GB 50016"],
    requirements: {
      minDoorWidth: 0.9,
      maxStepRise: 0.175,
      minCorridorWidth: 1.3,
      minStairWidth: 1.1,
      maxTravelDistance: 30,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 2.5,
      toiletOccupantRatio: 60,
      defaultMaxHeight: 100,
      defaultMaxFAR: 10
    },
    states: null
  }),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
