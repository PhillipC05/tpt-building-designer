import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'MX',
  name: "Mexico",
  continent: 'North America',
  family: null,
  standards: ind({
    structural: "NTC-Concreto (CDMX)",
    wind: "NTC-Criterios y Acciones (CDMX)",
    seismic: "NTC-Sismo (CDMX)",
    facade: "Not set",
    fire: "Not set",
    accessibility: "Not set",
    energy: "Not set",
  }),
  standardSources: sourced({
    structural: "https://paot.org.mx/centro/leyes-normas-htmls/reglamento-de-construcciones-1028.html",
    wind: "https://paot.org.mx/centro/leyes-normas-htmls/reglamento-de-construcciones-1028.html",
    seismic: "https://paot.org.mx/centro/leyes-normas-htmls/reglamento-de-construcciones-1028.html",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(0.68),
};
