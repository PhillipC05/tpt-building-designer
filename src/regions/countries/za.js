import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'ZA',
  name: "South Africa",
  continent: 'Africa',
  family: null,
  standards: ind({
    structural: "SANS 10100-1",
    wind: "SANS 10160-3",
    seismic: "SANS 10160-4",
    facade: "SANS 204",
    fire: "SANS 10400",
    accessibility: "SANS 10400-S",
    energy: "SANS 204",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://www.ndlambe.gov.za/wp-content/uploads/2023/07/SANS10400-PART-B-STRUCTURAL-DESIGN.pdf",
    seismic: "https://www.ndlambe.gov.za/wp-content/uploads/2023/07/SANS10400-PART-B-STRUCTURAL-DESIGN.pdf",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  loads: ind({
    live: 3,
    snow: 0.1,
    temperatureRange: [0, 40]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.15
  }),
  pricingFactor: ind(0.85),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': null }),
};
