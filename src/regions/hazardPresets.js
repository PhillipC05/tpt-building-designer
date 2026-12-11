/**
 * Named hazard values a user can pick instead of typing a factor. A preset sets the hazard fields of the
 * region panel; it is not stored as data for the region. Each preset has its source.
 *
 * NZ: Z-values from the MBIE "Z-values to determine seismic risk" page. The region default (0.4) is the
 * Wellington value, kept as the conservative fallback (the higher of the two); choose a preset to use
 * another city. See docs/regions.md, Decisions.
 */
export const HAZARD_PRESETS = Object.freeze({
  NZ: Object.freeze([
    Object.freeze({ label: 'Auckland (Z 0.13)', seismic: 0.13, source: 'https://www.building.govt.nz/managing-buildings/managing-earthquake-prone-buildings/how-the-earthquake-prone-building-system-works/z-values-seismic-risk' }),
    Object.freeze({ label: 'Wellington (Z 0.40)', seismic: 0.4, source: 'https://www.building.govt.nz/managing-buildings/managing-earthquake-prone-buildings/how-the-earthquake-prone-building-system-works/z-values-seismic-risk' }),
  ]),
});

export const presetsFor = (code) => HAZARD_PRESETS[code] ?? [];
