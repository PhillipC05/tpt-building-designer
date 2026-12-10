import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'KR',
  name: "South Korea",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "KDS (concrete part, to confirm)",
    wind: "KDS (wind part, to confirm)",
    seismic: "KDS 41 17 00",
    facade: "Not set",
    fire: "Not set",
    accessibility: "Not set",
    energy: "Not set",
  }),
  standardSources: sourced({
    structural: null,
    wind: null,
    seismic: "https://iisee.kenken.go.jp/net/seismic_design_code/korea/korea.htm",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.15),
};
