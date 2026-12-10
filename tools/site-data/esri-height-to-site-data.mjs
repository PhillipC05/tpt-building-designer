#!/usr/bin/env node
/**
 * Convert an ArcGIS height-control layer into the site data format read by SiteDataImporter.
 *
 * Inputs (both from the ArcGIS REST service of the layer):
 *   1. features: a query of the layer as GeoJSON, e.g.
 *        <layer>/query?where=1=1&outFields=*&returnGeometry=true&outSR=4326&f=geojson
 *   2. layer info: <layer>?f=pjson, which carries the coded-value domain for the height field
 *
 * Each coded value's label gives the height in metres, for example "32.5m / 8 storeys" or "13m".
 * Labels that do not start with a metre value (storeys only, bare numbers) are reported and skipped.
 * Meaning (Auckland Unitary Plan rule J 4.2, Additional Zone Height Control): where the map shows a
 * height, it overrides the standard zone height. Where no height is shown, the zone height applies, and that
 * zone height is NOT in this layer. Other overlays (viewshafts, airport approach paths, precincts) can also
 * limit height and are not in this layer either.
 *
 * Labels ending in "*" are kept but flagged needsReview, because the plan's meaning of the asterisk
 * should be checked before relying on the value.
 *
 * Usage: node tools/site-data/esri-height-to-site-data.mjs <features.geojson> <layer.json> <out.geojson>
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ATTRIBUTION =
  'Auckland Council, Height Variation Control layer (Auckland Unitary Plan). ' +
  'Converted for site checks; verify against the current plan maps before relying on it.';

const HEIGHT_RE = /^\s*(\d+(?:\.\d+)?)\s*m\b/i;

/** Metres from a coded-value label, or null if the label has no leading metre value. */
export function heightFromLabel(label) {
  const m = HEIGHT_RE.exec(label);
  return m ? Number(m[1]) : null;
}

/** Code -> label map for the first coded-value domain on a field of the layer. */
export function domainFromLayerInfo(layerInfo, fieldName) {
  const field = (layerInfo.fields || []).find(f => f.name === fieldName);
  const values = field?.domain?.codedValues;
  if (!values) throw new Error(`layer has no coded-value domain on field ${fieldName}`);
  return new Map(values.map(v => [v.code, v.name]));
}

/**
 * Convert the feature collection. Returns { geojson, report } without touching the file system.
 */
export function convertHeightLayer(featureCollection, layerInfo, { codeField = 'TYPE', nameField = 'NAME' } = {}) {
  if (!featureCollection || featureCollection.type !== 'FeatureCollection' || !Array.isArray(featureCollection.features)) {
    throw new Error('expected a GeoJSON FeatureCollection');
  }
  const labels = domainFromLayerInfo(layerInfo, codeField);
  const report = { input: featureCollection.features.length, converted: 0, needsReview: [], skipped: [] };
  const features = [];

  for (const feature of featureCollection.features) {
    const code = feature.properties?.[codeField];
    const label = labels.get(code);
    const place = feature.properties?.[nameField] ?? `object ${feature.properties?.OBJECTID ?? '?'}`;
    if (label === undefined) {
      report.skipped.push({ place, reason: `unknown code ${code}` });
      continue;
    }
    const height = heightFromLabel(label);
    if (height === null) {
      report.skipped.push({ place, reason: `no metre value in "${label}"` });
      continue;
    }
    const flagged = label.includes('*');
    if (flagged) report.needsReview.push({ place, label });
    features.push({
      type: 'Feature',
      properties: {
        kind: 'height_limit',
        maxHeightM: height,
        label: `${place} (${label})`,
        sourceCode: code,
        needsReview: flagged,
      },
      geometry: feature.geometry,
    });
    report.converted++;
  }

  return {
    geojson: { type: 'FeatureCollection', attribution: ATTRIBUTION, features },
    report,
  };
}

function main(argv) {
  const [featuresPath, layerPath, outPath] = argv;
  if (!featuresPath || !layerPath || !outPath) {
    console.error('usage: esri-height-to-site-data.mjs <features.geojson> <layer.json> <out.geojson>');
    return 2;
  }
  const { geojson, report } = convertHeightLayer(
    JSON.parse(readFileSync(featuresPath, 'utf8')),
    JSON.parse(readFileSync(layerPath, 'utf8')),
  );
  writeFileSync(outPath, JSON.stringify(geojson, null, 2) + '\n');
  console.log(`converted ${report.converted} of ${report.input} features -> ${outPath}`);
  for (const r of report.needsReview) console.log(`  review: ${r.place}: ${r.label}`);
  for (const s of report.skipped) console.log(`  skipped: ${s.place}: ${s.reason}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
