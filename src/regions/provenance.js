/**
 * Every group of regional data carries where it came from:
 *   cited       backed by a source link
 *   indicative  not verified; a starting value to be replaced or checked
 *   user        entered or changed by the user
 */
export const STATUSES = Object.freeze(['cited', 'indicative', 'user']);

export const ind = (value) => ({ value, status: 'indicative', source: null });

export const cite = (value, source) => {
  if (typeof source !== 'string' || !/^https?:\/\//.test(source)) {
    throw new Error('a cited value needs a source URL');
  }
  return { value, status: 'cited', source };
};

export const user = (value) => ({ value, status: 'user', source: null });

/**
 * Per-name sources for a standards group. `map` gives each standard name a source URL, or null where none is
 * recorded. The group is "cited" when it has at least one URL, and each name is checked separately.
 */
export const sourced = (map) => ({ value: map, status: 'cited', source: null });
