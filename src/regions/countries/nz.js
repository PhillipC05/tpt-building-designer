import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'NZ',
  name: "New Zealand",
  continent: 'Oceania',
  family: null,
  standards: ind({
    structural: "NZS 3101:2006",
    wind: "NZS 1170.2:2011",
    seismic: "NZS 1170.5:2004",
    facade: "NZS 4211:2006",
    fire: "NZS 4512:2019",
    accessibility: "NZS 4121:2001",
    energy: "NZS 4218:2009",
  }),
  standardSources: sourced({
    structural: "https://www.building.govt.nz/building-code-compliance/b-stability/b1-structure/acceptable-solutions-and-verification-methods",
    wind: null,
    seismic: "https://www.building.govt.nz/building-code-compliance/b-stability/b1-structure/acceptable-solutions-and-verification-methods",
    facade: null,
    fire: null,
    accessibility: null,
    energy: null,
  }),
  loads: ind({
    live: 3.5,
    snow: 0.6,
    temperatureRange: [-5, 35]
  }),
  hazardDefaults: ind({
    wind: 1.2,
    seismic: 0.4
  }),
  // Seismic 0.4 is the Wellington zone value (NZS 1170.5:2004). Auckland is 0.13. Set the site's own Z.
  pricingFactor: ind(1),
  // Setbacks match CodeComplianceChecker's NZ defaults. They are not checked against any district plan.
  siteDefaults: ind({ heightLimitM: null, setbacks: { front: 8, side: 5, rear: 6 }, parcelWidthM: null, parcelDepthM: null }),
  compliance: ind({
    codes: ["NZS 4121", "NZS 1170", "NZBC"],
    requirements: {
      minDoorWidth: 0.85,
      maxStepRise: 0.18,
      minCorridorWidth: 1.2,
      minStairWidth: 1.1,
      maxTravelDistance: 25,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 2,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 60,
      defaultMaxFAR: 5
    },
    states: null
  }),
  valueSources: sourced({ 'loads.live': null, 'loads.snow': null, 'loads.temperatureRange': null, 'hazardDefaults.wind': null, 'hazardDefaults.seismic': 'https://www.building.govt.nz/managing-buildings/managing-earthquake-prone-buildings/how-the-earthquake-prone-building-system-works/z-values-seismic-risk' }),
};
