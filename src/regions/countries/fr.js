import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'FR',
  name: "France",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "NF EN 1992-1-1/NA",
    wind: "NF EN 1991-1-4/NA",
    seismic: "NF EN 1998-1/NA",
    facade: "Not set",
    fire: "NF EN 1992-1-2/NA",
    accessibility: "Arrêté 2007 (accessibilité)",
    energy: "RE2020",
  }),
  standardSources: sourced({
    structural: "https://www.boutique.afnor.org/fr-fr/norme/nf-en-199211-na/eurocode-2-calcul-des-structures-en-beton-partie-11-regles-generales-et-reg/fa300691/604320",
    wind: null,
    seismic: null,
    facade: null,
    fire: "https://www.boutique.afnor.org/en-gb/standard/nf-en-199212-na/eurocode-2-design-of-concrete-structures-part-12-general-rules-structural-f/fa151418/29976",
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.18),
};
