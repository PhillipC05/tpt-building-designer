import { ind } from '../provenance.js';

// Seeded from the tables that existed before the catalogue (StandardsRegistry, MaterialsRegistry,
// CodeComplianceChecker). Values are unverified: every group is "indicative" until it is replaced with a cited one.
export default {
  code: 'BR',
  name: "Brazil",
  continent: 'South America',
  family: null,
  pricingFactor: ind(0.75),
};
