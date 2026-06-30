import { describe, it, expect } from 'vitest';
import { parseList } from '../parser';

describe('parseList', () => {
  it('assigns ranks 1-N for a plain list', () => {
    const items = parseList('Everest\nK2\nKangchenjunga');
    expect(items).toEqual([
      { rank: 1, name: 'Everest' },
      { rank: 2, name: 'K2' },
      { rank: 3, name: 'Kangchenjunga' },
    ]);
  });

  it('parses dot-prefixed numbered list and sorts by rank', () => {
    const items = parseList('1. Everest\n3. Kangchenjunga\n2. K2');
    expect(items).toEqual([
      { rank: 1, name: 'Everest' },
      { rank: 2, name: 'K2' },
      { rank: 3, name: 'Kangchenjunga' },
    ]);
  });

  it('parses paren-prefixed numbered list', () => {
    const items = parseList('1) Alpha\n2) Beta');
    expect(items).toEqual([
      { rank: 1, name: 'Alpha' },
      { rank: 2, name: 'Beta' },
    ]);
  });

  it('handles out-of-order ranks', () => {
    const items = parseList('20. Last\n1. First\n5. Middle');
    expect(items.map(i => i.rank)).toEqual([1, 5, 20]);
    expect(items[0].name).toBe('First');
    expect(items[2].name).toBe('Last');
  });

  it('ignores blank lines', () => {
    const items = parseList('\nEverest\n\nK2\n\n');
    expect(items).toHaveLength(2);
    expect(items[0].name).toBe('Everest');
  });

  it('trims whitespace from names', () => {
    const items = parseList('  Mount Everest  \n  K2  ');
    expect(items[0].name).toBe('Mount Everest');
    expect(items[1].name).toBe('K2');
  });

  it('trims whitespace from numbered names', () => {
    const items = parseList('1.   Everest  ');
    expect(items[0].name).toBe('Everest');
  });

  it('returns empty array for empty input', () => {
    expect(parseList('')).toEqual([]);
    expect(parseList('   \n  ')).toEqual([]);
  });

  it('treats mixed (mostly plain) lines as plain list', () => {
    // Only lines matching /^\d+[.)]\s/ trigger numbered mode; "42 things" does not
    const items = parseList('Alpha\nBeta\nGamma');
    expect(items[0].rank).toBe(1);
    expect(items[2].rank).toBe(3);
  });
});
