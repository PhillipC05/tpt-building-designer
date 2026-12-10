import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'ES',
  name: "Spain",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "Código Estructural (2021)",
    wind: "CTE DB-SE-AE",
    seismic: "NCSE-02",
    facade: "CTE DB-HS",
    fire: "CTE DB-SI",
    accessibility: "CTE DB-SUA",
    energy: "CTE DB-HE",
  }),
  standardSources: sourced({
    structural: null,
    wind: "https://www.codigotecnico.org/Guias/ReglamentacionEdificacion/SE.html",
    seismic: "https://www.boe.es/eli/es/rd/2002/09/27/997",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.02),
};
