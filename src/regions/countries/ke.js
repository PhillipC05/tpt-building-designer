import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'KE',
  name: "Kenya",
  continent: 'Africa',
  family: null,
  standards: ind({
    structural: "BS 8110",
    wind: "CP 3: Chapter V",
    seismic: "No Standard",
    facade: "Generic",
    fire: "BS 9999",
    accessibility: "Kenya Access Act 2010",
    energy: "Generic"
  }),
  loads: ind({
    live: 3.5,
    snow: 0,
    temperatureRange: [10, 35]
  }),
  hazardDefaults: ind({
    wind: 1.4,
    seismic: 0.1
  }),
  traits: ind({
    developingMarket: true
  }),
  pricingFactor: ind(0.79),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
