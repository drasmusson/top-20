import type { ListItem } from './types';

export function parseList(text: string): ListItem[] {
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const numbered = lines.some(l => /^\d+[.)]\s/.test(l));

  if (numbered) {
    return lines
      .map(l => {
        const m = l.match(/^(\d+)[.)]\s*(.+)/);
        return m ? { rank: +m[1], name: m[2].trim() } : null;
      })
      .filter((x): x is ListItem => x !== null)
      .sort((a, b) => a.rank - b.rank);
  }

  return lines.map((l, i) => ({ rank: i + 1, name: l }));
}
