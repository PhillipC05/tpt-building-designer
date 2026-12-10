import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'BR',
  name: "Brazil",
  continent: 'South America',
  family: null,
  standards: ind({
    structural: "ABNT NBR 6118",
    wind: "ABNT NBR 6123",
    seismic: "ABNT NBR 15421",
    facade: "ABNT NBR 15575",
    fire: "ABNT NBR 9077",
    accessibility: "ABNT NBR 9050",
    energy: "Not set",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://www.normas.com.br/visualizar/abnt-nbr-nm/5616/nbr6123-forcas-devidas-ao-vento-em-edificacoes",
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(0.75),
};
