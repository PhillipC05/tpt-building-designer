/**
 * Code families: standards shared by several countries (for example the Eurocodes). A country names its
 * family with `family: 'key'` and overrides only what differs. Same shape as a country profile, without
 * `code`, `name` or `continent`:
 *
 *   eurocodes: { standards: cite({ structural: 'EN 1992', ... }, 'https://...') }
 *
 * No families are defined yet; they arrive with the researched jurisdictions.
 */
export default {};
