import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'EU',
  name: "European Union",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "EN 1992-1-1",
    wind: "EN 1991-1-4",
    seismic: "EN 1998-1",
    facade: "EN 13830",
    fire: "EN 1991-1-2",
    accessibility: "EN 17210",
    energy: "EPBD"
  }),
  loads: ind({
    live: 2,
    snow: 0.9,
    temperatureRange: [-15, 38]
  }),
  hazardDefaults: ind({
    wind: 1.1,
    seismic: 0.25
  }),
  compliance: ind({
    codes: ["EN 1990", "Eurocodes", "EN 13201"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.17,
      minCorridorWidth: 1.2,
      minStairWidth: 1,
      maxTravelDistance: 30,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 1.8,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 50,
      defaultMaxFAR: 5
    },
    states: null
  }),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
