/**
 * Unit tests for the Pareto front used by the storey sweep.
 */

import { describe, it, expect } from 'vitest';
import { dominates, paretoFront } from '../src/core/ParetoFront.js';

const OBJECTIVES = [
  { key: 'cost', sense: 'min' },
  { key: 'carbon', sense: 'min' },
  { key: 'area', sense: 'max' },
];

describe('dominates', () => {
  it('is true when better on one measure and no worse on the others', () => {
    const a = { cost: 10, carbon: 5, area: 100 };
    const b = { cost: 12, carbon: 5, area: 100 };
    expect(dominates(a, b, OBJECTIVES)).toBe(true);
    expect(dominates(b, a, OBJECTIVES)).toBe(false);
  });

  it('respects max objectives', () => {
    const a = { cost: 10, carbon: 5, area: 120 };
    const b = { cost: 10, carbon: 5, area: 100 };
    expect(dominates(a, b, OBJECTIVES)).toBe(true);
  });

  it('is false for identical points (nothing strictly better)', () => {
    const a = { cost: 10, carbon: 5, area: 100 };
    expect(dominates(a, { ...a }, OBJECTIVES)).toBe(false);
  });

  it('is false when the points trade off against each other', () => {
    const cheap = { cost: 10, carbon: 9, area: 100 };
    const green = { cost: 12, carbon: 5, area: 100 };
    expect(dominates(cheap, green, OBJECTIVES)).toBe(false);
    expect(dominates(green, cheap, OBJECTIVES)).toBe(false);
  });
});

describe('paretoFront', () => {
  it('keeps trade-off options and drops dominated ones', () => {
    const points = [
      { id: 'cheap-dirty', cost: 10, carbon: 9, area: 100 },
      { id: 'dominated', cost: 12, carbon: 9, area: 90 },
      { id: 'green', cost: 12, carbon: 5, area: 100 },
      { id: 'big', cost: 15, carbon: 8, area: 150 },
    ];
    const marked = paretoFront(points, OBJECTIVES);
    const front = Object.fromEntries(marked.map(p => [p.id, p.onFront]));
    expect(front).toEqual({
      'cheap-dirty': true,
      dominated: false,
      green: true,
      big: true,
    });
  });

  it('returns points in input order with all original fields', () => {
    const points = [{ id: 'a', cost: 1, carbon: 1, area: 1 }, { id: 'b', cost: 2, carbon: 2, area: 0 }];
    const marked = paretoFront(points, OBJECTIVES);
    expect(marked.map(p => p.id)).toEqual(['a', 'b']);
    expect(marked[0].onFront).toBe(true);
    expect(marked[1].onFront).toBe(false);
  });

  it('marks a single point as on the front', () => {
    expect(paretoFront([{ cost: 1, carbon: 1, area: 1 }], OBJECTIVES)[0].onFront).toBe(true);
  });
});
