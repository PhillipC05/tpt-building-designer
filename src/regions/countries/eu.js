import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'EU',
  name: "European Union",
  continent: 'Europe',
  family: null,
  standards: ind({
    structural: "EN 1992-1-1",
    wind: "EN 1991-1-4",
    seismic: "EN 1998-1",
    facade: "EN 13830",
    fire: "EN 1991-1-2",
    accessibility: "EN 17210",
    energy: "EPBD"
  }),
  loads: ind({
    live: 2,
    snow: 0.9,
    temperatureRange: [-15, 38]
  }),
  hazardDefaults: ind({
    wind: 1.1,
    seismic: 0.25
  }),
  compliance: ind({
    codes: ["EN 1990", "Eurocodes", "EN 13201"],
    requirements: {
      minDoorWidth: 0.8,
      maxStepRise: 0.17,
      minCorridorWidth: 1.2,
      minStairWidth: 1,
      maxTravelDistance: 30,
      minWindowRatio: 0.1,
      minVentRatio: 0.05,
      maxFacadeUValue: 1.8,
      toiletOccupantRatio: 50,
      defaultMaxHeight: 50,
      defaultMaxFAR: 5
    },
    states: null
  }),
};
