import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'SA',
  name: "Saudi Arabia",
  continent: 'Middle East',
  family: null,
  standards: ind({
    structural: "SBC 304 (concrete)",
    wind: "SBC 301 (loads)",
    seismic: "SBC 301 (loads)",
    facade: "Not set",
    fire: "Not set",
    accessibility: "Not set",
    energy: "Not set",
  }),
  standardSources: sourced({
    structural: "https://icc-es.org/wp-content/uploads/report-directory/ESR-5184.pdf",
    wind: null,
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(0.82),
};
