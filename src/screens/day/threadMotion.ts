/** Part du tracé qui revient à chaque séance, de 0 à 1 : moitié haute, puis onde ou moitié basse. */
export function stretch(
  index: number,
  current: number,
): { before: [number, number]; after: [number, number] } {
  const rows = current + 1;
  const from = index / rows;
  const to = (index + 1) / rows;
  const middle = from + (to - from) * (index === current ? 0.4 : 0.5);
  return { before: [from, middle], after: [middle, to] };
}

/** Une journée chargée ne doit pas faire durer le tracé. */
export const traceMs = (current: number): number => Math.min(1100, 420 + 140 * current);

let traced: number | undefined;

/** Vrai une seule fois par séance : le fil ne se retrace pas à chaque retour sur l'onglet. */
export const shouldTrace = (id: number | undefined): boolean => id !== undefined && traced !== id;
export const markTraced = (id: number | undefined): void => {
  traced = id;
};
