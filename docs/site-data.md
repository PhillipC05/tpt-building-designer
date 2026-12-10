# Site data: file format and checks

Site data lets you check a building against the planning limits and hazard factors for one site. It works in any region. The built-in starting values are region-specific, and NZ is the only region with defaults so far.

Nothing is uploaded. In the web GUI the file stays in the browser. In the CLI it is read from disk.

## The file

A GeoJSON `FeatureCollection`. Coordinates are `[longitude, latitude]`. Each feature is a `Polygon` or `MultiPolygon` (outer rings only) with a `kind` property:

| `kind` | Properties | Meaning |
| --- | --- | --- |
| `height_limit` | `maxHeightM` (positive number) | Highest permitted building height in metres |
| `parcel` | `frontSetbackM`, `sideSetbackM`, `rearSetbackM` (zero or more) | Parcel outline and minimum distances from its boundary |
| `hazard` | `seismicZoneFactor` and/or `windLoadFactor` | Site hazard factors. Values must be above 0 and at most 1 (seismic) or 3 (wind) |

Optional `label` on any feature is shown in results.

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "kind": "height_limit", "maxHeightM": 32.5, "label": "Zone overlay" },
      "geometry": { "type": "Polygon", "coordinates": [[[174.76, -36.85], [174.77, -36.85], [174.77, -36.84], [174.76, -36.84], [174.76, -36.85]]] }
    }
  ]
}
```

The loader rejects the whole file if any feature is invalid, and names the feature index.

## Where each value comes from

For each value (height limit, setbacks, parcel size, hazard factors), a value from the file wins where the file covers the location. Otherwise the built-in assumptions for the region apply. Results say which values were assumed.

- Where several features of one kind contain the location, the most restrictive value is used: lowest height limit, largest setbacks, highest hazard factors.
- Setbacks are applied all round, using the largest of front, side and rear, because the data does not say which edge is the frontage.

## Footprint position

The footprint is checked against the parcel outline, not just its bounding box. Three placement modes:

- `best` (default): searches the parcel for any position that keeps the setbacks clear.
- `centre`: centres the footprint on the parcel centroid. Irregular parcels can have a centroid close to the boundary, so this can fail where `best` passes.
- `offset`: places the footprint at an east/north distance, in metres, from the centroid.

If no position fits, the result says so.

## Region assumptions

Built-in starting values are the `siteDefaults` of each region in the region catalogue (`src/regions/countries/`). They are not planning law. Check them against the local council's maps.

- NZ: setbacks 8 m front, 5 m side, 6 m rear. No height limit, and parcel size unknown.
- Other regions: empty. Checks report that the data is missing rather than applying another country's numbers. Enter values in the GUI's Assumptions section, or load a site file.

Changing the region in the GUI loads that region's assumptions and discards edits made under the previous region.

## Using it

**Web GUI:** in the GIS section, look up the site, then choose a site data file. The check runs against the site location.

**CLI:**

```bash
npm start -- --site-data site.geojson --site=-36.79086,174.77406 --placement best --no-reports
```

- Use `--site=lat,lng` with an equals sign, because a negative latitude otherwise reads as a flag.
- `--placement centre` or `--placement offset --offset 3,-2` select the footprint position.

## Regional factors

If the site file has no hazard factors for a location, the structural engine falls back to the regional defaults in `src/core/StandardsRegistry.js` for the selected region. File values are used as given; they are not checked against NZS 1170.2 or 1170.5.

## Converting Auckland height data

`tools/site-data/esri-height-to-site-data.mjs` converts an Auckland Council Height Variation Control layer into `height_limit` features:

```bash
node tools/site-data/esri-height-to-site-data.mjs <features.geojson> <layer.json> <out.geojson>
```

The conversion applies Proposed Auckland Unitary Plan rule J 4.2: a mapped height replaces the zone height where it is shown, and the zone height applies where no height is mapped. The zone height layer is not yet in the data, so a site with no height overlay gets no height check.

## Limitations

- Only one parcel is used for the footprint check (the first one containing the site).
- Zone heights, other overlays (viewshafts, airport approach, precincts, transmission corridors) are not included.
- Parcel outlines are for indicative checks only. They are not a survey and do not define legal boundaries. LINZ content is CC BY 4.0: attribute it as "Sourced from LINZ. CC BY 4.0" (see https://www.linz.govt.nz/products-services/data/licensing-and-using-data/attributing-linz-data). The Auckland height layer licence still needs verifying before redistribution.
