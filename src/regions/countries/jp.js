import { ind, sourced } from '../provenance.js';

// Values are unverified. Standards names are indicative; standardSources gives a source URL for a name where one was found.
export default {
  code: 'JP',
  name: "Japan",
  continent: 'Asia',
  family: null,
  standards: ind({
    structural: "Building Standards Act (structural provisions)",
    wind: "Building Standards Act (wind provisions)",
    seismic: "Building Standards Act (seismic provisions)",
    facade: "Not set",
    fire: "Building Standards Act (fire provisions)",
    accessibility: "Heart Building Act",
    energy: "Act on Improvement of Energy Consumption Performance",
  }),
  standardSources: sourced({
    structural: "https://www.japaneselawtranslation.go.jp/en/laws/view/4024/en",
    wind: "https://www.japaneselawtranslation.go.jp/en/laws/view/4024/en",
    seismic: "https://www.japaneselawtranslation.go.jp/en/laws/view/4024/en",
    facade: null,
    fire: "https://www.japaneselawtranslation.go.jp/en/laws/view/4024/en",
    accessibility: null,
    energy: null,
  }),
  pricingFactor: ind(1.37),
  compliance: ind({
    codes: ["JIS", "Building Standards Law"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.18,
      minCorridorWidth: 1.2,
      minStairWidth: 1.2,
      maxTravelDistance: 20,
      minWindowRatio: 0.15,
      minVentRatio: 0.06,
      maxFacadeUValue: 1.6,
      toiletOccupantRatio: 40,
      defaultMaxHeight: 45,
      defaultMaxFAR: 8
    },
    states: null
  }),
};
