import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'ID',
  name: "Indonesia",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "SNI 2847:2019",
    wind: "SNI 1727:2020",
    seismic: "SNI 1726:2019",
    facade: "Generic",
    fire: "SNI 03-1741",
    accessibility: "Generic",
    energy: "SNI 03-6462",
  }),
  standardSources: sourced({
    structural: null,
    wind: null,
    seismic: "https://iisee.kenken.go.jp/worldlist/Web/27_Indonesia.htm",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  loads: ind({
    live: 3,
    snow: 0,
    temperatureRange: [20, 35]
  }),
  hazardDefaults: ind({
    wind: 1.3,
    seismic: 0.5
  }),
  traits: ind({
    developingMarket: true
  }),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
