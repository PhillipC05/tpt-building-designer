import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'NG',
  name: "Nigeria",
  continent: 'Africa',
  family: null,
  standards: ind({
    structural: "BS 8110",
    wind: "NIS 103",
    seismic: "No Standard",
    facade: "Generic",
    fire: "NFPA 101",
    accessibility: "Generic",
    energy: "Generic"
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [15, 38]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.05
  }),
  traits: ind({
    developingMarket: true
  }),
  pricingFactor: ind(0.64),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
