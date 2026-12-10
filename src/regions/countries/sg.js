import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'SG',
  name: "Singapore",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "SS EN 1992-1-1 with SG NA",
    wind: "SS EN 1991-1-4 with SG NA",
    seismic: "SS EN 1998-1",
    facade: "SS 533",
    fire: "SS CP 10",
    accessibility: "SS 473",
    energy: "BCA Green Mark",
  }),
  standardSources: sourced({
    structural: "https://www1.bca.gov.sg/docs/default-source/docs-corp-regulatory/approveddoc.pdf",
    wind: "https://www1.bca.gov.sg/docs/default-source/docs-corp-regulatory/approveddoc.pdf",
    seismic: "https://www1.bca.gov.sg/docs/default-source/docs-corp-regulatory/approveddoc.pdf",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [22, 35]
  }),
  hazardDefaults: ind({
    wind: 1.6,
    seismic: 0
  }),
  pricingFactor: ind(1.48),
  compliance: ind({
    codes: ["BCA", "SS CP"],
    requirements: {
      minDoorWidth: 0.9,
      maxStepRise: 0.175,
      minCorridorWidth: 1.2,
      minStairWidth: 1.2,
      maxTravelDistance: 25,
      minWindowRatio: 0.1,
      minVentRatio: 0.06,
      maxFacadeUValue: 2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 280,
      defaultMaxFAR: 25
    },
    states: null
  }),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
