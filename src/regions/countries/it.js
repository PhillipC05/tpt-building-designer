import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'IT',
  name: "Italy",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "NTC 2018 (concrete)",
    wind: "NTC 2018 (actions: wind)",
    seismic: "NTC 2018 (seismic)",
    facade: "Not set",
    fire: "DM 3 agosto 2015",
    accessibility: "DM 236/1989",
    energy: "DM 26/06/2015",
  }),
  standardSources: sourced({
    structural: "https://ance.it/wp-content/uploads/archive/31620-Decreto%2017%20gennaio%202018_NTC.pdf",
    wind: "https://ance.it/wp-content/uploads/archive/31620-Decreto%2017%20gennaio%202018_NTC.pdf",
    seismic: "https://ance.it/wp-content/uploads/archive/31620-Decreto%2017%20gennaio%202018_NTC.pdf",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(0.98),
};
