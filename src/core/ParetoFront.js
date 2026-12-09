/**
 * Pareto front for multi-objective design comparison.
 *
 * An option is on the front when no other option is at least as good on every
 * objective and strictly better on one. The front shows the real trade-offs:
 * moving along it improves one measure only by giving up another.
 */

/**
 * @typedef {{ key: string, sense: 'min' | 'max' }} Objective
 */

/** True when `a` dominates `b`: no worse on every objective, strictly better on at least one. */
export function dominates(a, b, objectives) {
  let strictlyBetter = false;
  for (const { key, sense } of objectives) {
    const better = sense === 'min' ? a[key] < b[key] : a[key] > b[key];
    const worse = sense === 'min' ? a[key] > b[key] : a[key] < b[key];
    if (worse) return false;
    if (better) strictlyBetter = true;
  }
  return strictlyBetter;
}

/**
 * Mark each point with `onFront`. Points are returned in the input order.
 * @param {object[]} points
 * @param {Objective[]} objectives
 */
export function paretoFront(points, objectives) {
  return points.map((point, i) => ({
    ...point,
    onFront: !points.some((other, j) => j !== i && dominates(other, point, objectives)),
  }));
}
