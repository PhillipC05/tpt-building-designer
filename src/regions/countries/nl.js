import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'NL',
  name: "Netherlands",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "NEN-EN 1992-1-1 with NB",
    wind: "NEN-EN 1991-1-4 with NB",
    seismic: "NEN-EN 1998-1 with NB",
    facade: "Not set",
    fire: "Bouwbesluit (fire rules)",
    accessibility: "Bouwbesluit (accessibility rules)",
    energy: "BBL 2012",
  }),
  standardSources: sourced({
    structural: "https://connect.nen.nl/Standard/Detail/3757023",
    wind: null,
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.25),
};
