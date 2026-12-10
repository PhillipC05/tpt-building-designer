import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'AE',
  name: "United Arab Emirates",
  continent: 'Middle East',
  family: null,
  standards: ind({
    structural: "Dubai Building Code 2021 (concrete)",
    wind: "Dubai Building Code 2021 / ASCE 7 (Dubai Administrative Resolution 37/2021)",
    seismic: "Dubai Building Code 2021",
    facade: "Not set",
    fire: "Not set",
    accessibility: "Not set",
    energy: "Not set",
  }),
  standardSources: sourced({
    structural: "https://u.ae/-/media/Documents-2023/Dubai-Building-Code_English_2021-Edition_compressed-(1).pdf",
    wind: "https://dlp.dubai.gov.ae/Legislation%20Reference/2021/Administrative%20Resolution%20No.%20(37)%20of%202021%20Amending%20the%20Bylaw%20Concerning.html",
    seismic: "https://u.ae/-/media/Documents-2023/Dubai-Building-Code_English_2021-Edition_compressed-(1).pdf",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(0.95),
};
