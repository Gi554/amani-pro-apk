/**
 * Tenue de saison, posée sur toute l'application puis retirée seule à la date prévue.
 * Mêmes dates que dans Amani Patient. Elles suivent l'horloge du téléphone : aucune nouvelle
 * version n'est nécessaire à la fin.
 */
export type Season = '2027';

/** Mois comptés à partir de 0, comme dans `Date`. `end` est le premier jour sans la tenue. */
export const EDITION_2027 = {
  start: new Date(2026, 11, 26),
  end: new Date(2027, 2, 1),
} as const;

/** « Bonne année » se dit en janvier. En février, la Journée redit bonjour. */
const NEW_YEAR = { start: new Date(2027, 0, 1), end: new Date(2027, 1, 1) } as const;

const within = (now: Date, { start, end }: { start: Date; end: Date }): boolean =>
  now >= start && now < end;

export const seasonAt = (now: Date): Season | null => (within(now, EDITION_2027) ? '2027' : null);

export const isNewYear = (now: Date): boolean => within(now, NEW_YEAR);
