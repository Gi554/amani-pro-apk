export type Role = 'PROFESSIONAL' | 'VOLUNTEER';

/** Mêmes formes que les liens renvoyés par le service. */
export interface PersonLink {
  id: number;
  /** Demande reçue, pas encore acceptée. */
  pending: boolean;
  /** Pseudonyme, ou « Contact 12 ». Jamais le nom. */
  label: string;
}

export interface PeoplePage {
  rows: readonly PersonLink[];
  page: number;
  more: boolean;
}

export type Decision = 'accept' | 'reject';
export type PeopleDone = Decision | 'close';

/** Relevé partagé. Chaque mesure va de 1 à 5. La note personnelle n'est jamais transmise. */
export interface SharedEntry {
  id: number;
  /** Jour choisi par la personne, `AAAA-MM-JJ`. */
  date: string;
  mood: number;
  energy: number;
  anxiety: number;
  sleep: number;
  emotions: readonly string[];
  /** D'où ça vient : travail, famille… */
  context: readonly string[];
}

export interface SharedResult {
  id: number;
  title: string;
  /** Repère donné par le questionnaire. */
  label: string;
  description?: string;
  /** Instant en millisecondes. */
  completedAt: number;
}

export interface SharedFile {
  /** Trente derniers jours. `null` quand les relevés n'ont pas pu être lus. */
  entries: readonly SharedEntry[] | null;
  /** `null` quand les résultats n'ont pas pu être lus. */
  results: readonly SharedResult[] | null;
}

export const split = (rows: readonly PersonLink[]) => ({
  requests: rows.filter(({ pending }) => pending),
  people: rows.filter(({ pending }) => !pending),
});

export type Measure = 'mood' | 'energy' | 'anxiety' | 'sleep';

/** Mots vus par la personne quand elle remplit son relevé. */
export const measures: Record<Measure, { label: string; low: string; high: string }> = {
  mood: { label: 'Humeur', low: 'Très lourde', high: 'Très légère' },
  energy: { label: 'Énergie', low: 'Basse', high: 'Haute' },
  anxiety: { label: 'Tension', low: 'Relâchée', high: 'Très tendue' },
  sleep: { label: 'Sommeil', low: 'Haché', high: 'Réparateur' },
};

export const PERIOD = 30;

/** Midi évite qu'un changement d'heure fasse glisser la date. */
export function parseDay(date: string): number | undefined {
  const match = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const time = new Date(year, month - 1, day, 12);
  return time.getMonth() === month - 1 && time.getDate() === day ? time.getTime() : undefined;
}

const dayNumber = (time: number): number => {
  const date = new Date(time);
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
};

export interface Point {
  /** 0 pour le premier jour de la période, 29 pour aujourd'hui. */
  day: number;
  value: number;
}

/** Points d'une mesure, du plus ancien au plus récent. Une valeur hors échelle n'est pas dessinée. */
export function pointsOf(
  entries: readonly SharedEntry[],
  measure: Measure,
  now: number,
): Point[] {
  const today = dayNumber(now);
  return entries
    .flatMap((entry) => {
      const time = parseDay(entry.date);
      const value = entry[measure];
      if (time === undefined || !Number.isInteger(value) || value < 1 || value > 5) return [];
      const day = dayNumber(time) - today + PERIOD - 1;
      return day >= 0 && day < PERIOD ? [{ day, value }] : [];
    })
    .sort((a, b) => a.day - b.day);
}

/** Jours qui se suivent : seuls eux sont reliés. Un jour sans relevé laisse un vide visible. */
export function runs(points: readonly Point[]): Point[][] {
  const all: Point[][] = [];
  for (const point of points) {
    const last = all.at(-1);
    if (last && last.at(-1)?.day === point.day - 1) last.push(point);
    else all.push([point]);
  }
  return all;
}

const count = (value: number, word: string): string => `${value} ${word}${value > 1 ? 's' : ''}`;

/** Le graphique dit en mots, sans interprétation. */
export function describePoints(points: readonly Point[]): string {
  const last = points.at(-1);
  if (!last) return 'Aucun relevé partagé sur 30 jours.';
  const values = points.map(({ value }) => value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = low === high ? `toujours ${low} sur 5` : `de ${low} à ${high} sur 5`;
  return `${count(points.length, 'relevé')} sur 30 jours, ${range}. Dernier : ${last.value} sur 5.`;
}

export const latestFirst = (entries: readonly SharedEntry[]): SharedEntry[] =>
  entries
    .filter(({ date }) => parseDay(date) !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date));

const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre',
  'octobre', 'novembre', 'décembre',
] as const;

export function shortDate(time: number, now: number): string {
  const date = new Date(time);
  const number = date.getDate() === 1 ? '1er' : `${date.getDate()}`;
  const year = date.getFullYear() === new Date(now).getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${number} ${MONTHS[date.getMonth()]}${year}`;
}

/** Rien n'est partagé, et tout a bien été lu. */
export const nothingShared = ({ entries, results }: SharedFile): boolean =>
  entries?.length === 0 && results?.length === 0;
