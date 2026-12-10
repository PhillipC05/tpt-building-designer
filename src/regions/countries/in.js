import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'IN',
  name: "India",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "IS 456:2000",
    wind: "IS 875 Part 3",
    seismic: "IS 1893 (Part 1):2016",
    facade: "IS 16700",
    fire: "IS 16413",
    accessibility: "IS 15593",
    energy: "ECBC 2017",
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
    live: 4,
    snow: 0.3,
    temperatureRange: [0, 45]
  }),
  hazardDefaults: ind({
    wind: 1.4,
    seismic: 0.4
  }),
  pricingFactor: ind(0.52),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
