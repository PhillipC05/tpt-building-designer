import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'HK',
  name: "Hong Kong",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "Code of Practice for Structural Use of Concrete 2013",
    wind: "Code of Practice on Wind Effects in Hong Kong 2019",
    seismic: "Not set",
    facade: "Not set",
    fire: "Not set",
    accessibility: "Design Manual: Barrier Free Access",
    energy: "Building Energy Code",
  }),
  standardSources: sourced({
    structural: "https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/SUC2013_Amend2017e.pdf",
    wind: "https://www.bd.gov.hk/doc/en/resources/codes-and-references/practice-notes-and-circular-letters/circular/CL_WC2019e.pdf",
    seismic: null,
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.55),
};
