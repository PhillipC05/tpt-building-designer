# Regions

The region catalogue (`src/regions/`) holds what depends on the country: standards names, loads, hazard defaults, pricing and site defaults.

## How a region is resolved

Layers, each overriding the one before:

1. **Generic baseline** (`generic.js`): placeholder values that make no claim about any country.
2. **Code family** (`families/`): standards shared by several countries. None yet.
3. **Country** (`countries/`): the country's own values.
4. **User overrides**: edits made in the GUI or loaded from a region profile file.

## Where values come from

Every group carries a status:

- `cited`: backed by a source. For standard names, `standardSources` gives a source URL per name, or null where none is recorded yet.
- `indicative`: not verified. Standard names are indicative until checked against the official text.
- `user`: entered by the user.

A resolved group also has `origin`: the layer that set it (`generic`, `family`, `country` or `user`). A value with origin `generic` is a placeholder, not data for that region. The GUI and the CLI say so.

## Adding or correcting a country

1. Copy `countries/nz.js` to `countries/<code>.js` and set `code`, `name`, `continent`.
2. Set `standards` (the standard names) and `standardSources` (a URL per name, or null). Use the official body's page, not a commercial summary.
3. Set `loads` and `hazardDefaults` only if you have a source. Otherwise leave them out and the generic placeholders apply.
4. Add the file to `countries/index.js`.
5. Run `npm test`. `tests/Regions.test.js` checks structure, statuses and URLs.

## Known gaps

- Loads and hazard values are generic for every country except NZ and the 12 regions seeded earlier.
- Standard names that have no URL in `standardSources` are not yet checked.
- Commercial translations (for example the Chinese codes) are not treated as sources.
- Dubai (AE) codes apply to Dubai emirate only; they are not federal UAE codes.
- Mexico (MX) names are Mexico City's NTC; other states differ.
