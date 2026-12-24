/** Le pagne 2027, en points de tissage. Motif original : il ne copie aucun tissu existant. */

/** Côté d'un point. */
export const CELL = 10;
export const FRINGE = 12;
export const STITCH_WIDTH = 3.6;

export type Thread = 'gold' | 'cream';

export interface WeaveRow {
  y: number;
  thread: Thread;
  path: string;
}

const TWO = ['111111', '111111', '000011', '000011', '111111', '111111', '110000', '110000', '111111', '111111'];
const ZERO = ['111111', '111111', '110011', '110011', '110011', '110011', '110011', '110011', '111111', '111111'];
const SEVEN = ['111111', '111111', '000011', '000011', '000110', '000110', '001100', '001100', '001100', '001100'];
const YEAR = [TWO, ZERO, TWO, SEVEN];

/** Un point : deux fils courts, l'un sous l'autre. */
const stitch = (column: number, y: number): string => {
  const x = column * CELL + 2.4;
  return `M${x} ${y + 2.6}h5.2M${x} ${y + 7.2}h5.2`;
};

const row = (y: number, thread: Thread, columns: number[]): WeaveRow => ({
  y,
  thread,
  path: columns.map((column) => stitch(column, y)).join(''),
});

/** Zigzag de trois rangs. `down` pointe vers le bas du tissu. */
export function zigzag(columns: number, top: number, down: boolean): WeaveRow[] {
  return [0, 1, 2].map((line) => {
    const depth = down ? 2 - line : line;
    const filled = Array.from({ length: columns }, (_, column) => column).filter((column) => {
      const distance = Math.abs((column % 6) - 3);
      return distance === depth || (distance === 3 && depth === 2);
    });
    return row(top + line * CELL, line === 1 ? 'cream' : 'gold', filled);
  });
}

export interface Weave {
  height: number;
  rows: WeaveRow[];
}

/** « 2027 » sur une ligne, pour le haut de la Journée. */
export function smallWeave(columns: number): Weave {
  const height = 190;
  const start = Math.floor((columns - 30) / 2);
  const digits = TWO.map((_, line) =>
    row(
      50 + line * CELL,
      'gold',
      YEAR.flatMap((digit, index) =>
        [...(digit[line] ?? '')].flatMap((dot, x) => (dot === '1' ? [start + index * 8 + x] : [])),
      ),
    ),
  );
  return {
    height,
    rows: [...zigzag(columns, 0, false), ...digits, ...zigzag(columns, height - 30, true)],
  };
}

/** « 20 » au-dessus de « 27 », pour l'ouverture. Chaque point du chiffre en prend quatre. */
export function largeWeave(columns: number): Weave {
  const height = 510;
  const start = Math.floor((columns - 27) / 2);
  const digits = [0, 1].flatMap((half) =>
    Array.from({ length: 20 }, (_, line) =>
      row(
        60 + half * 220 + line * 9.5,
        'gold',
        YEAR.slice(half * 2, half * 2 + 2).flatMap((digit, index) =>
          [...(digit[Math.floor(line / 2)] ?? '')].flatMap((dot, x) => {
            const column = start + index * 15 + x * 2;
            return dot === '1' ? [column, column + 1] : [];
          }),
        ),
      ),
    ),
  );
  return {
    height,
    rows: [...zigzag(columns, 0, false), ...digits, ...zigzag(columns, height - 30, true)],
  };
}

/** Franges sous le tissu : une sur six est dorée, sous la pointe du zigzag. */
export function fringe(columns: number, y: number): { plain: string; gold: string } {
  const strand = (gold: boolean) =>
    Array.from({ length: columns }, (_, column) =>
      (column % 6 === 3) === gold ? `M${column * CELL + 5} ${y}v${8 + (column % 3)}` : '',
    ).join('');
  return { plain: strand(false), gold: strand(true) };
}

/** Coutures entre les bandes tissées. */
export const seams = (columns: number, height: number): string =>
  Array.from({ length: Math.ceil(columns / 6) }, (_, i) => `M${i * 60} 0V${height}`).join('');
