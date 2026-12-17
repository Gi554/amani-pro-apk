/**
 * Séances passées. Le serveur ne filtre que par statut et trie par dernière modification :
 * aucune période ne se choisit, et une page ne dit rien des suivantes.
 */
export type HistoryFilter = 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface HistoryEntry {
  id: number;
  /** Statut du serveur. Un statut inconnu reste lisible. */
  code: string;
  /** Heure prévue. `null` : le serveur ne l'a pas donnée. */
  start: number | null;
  /** Vidéo, Audio ou Messages. */
  mode: string;
  /** Pseudonyme, s'il est connu. Jamais le nom. */
  label?: string;
  durationMinutes?: number;
  startedAt?: number;
  endedAt?: number;
  /** Qui a annulé. Le motif écrit n'est jamais affiché. */
  cancelledBy?: 'you' | 'other';
}

export interface HistoryPage {
  filter: HistoryFilter;
  page: number;
  more: boolean;
  /** Des lignes illisibles ont été écartées. */
  partial: boolean;
  entries: readonly HistoryEntry[];
}

export const filters: readonly { value: HistoryFilter; label: string }[] = [
  { value: 'COMPLETED', label: 'Terminées' },
  { value: 'CANCELLED', label: 'Annulées' },
  { value: 'NO_SHOW', label: 'Absences' },
];

export interface HistoryMonth {
  /** Premier jour du mois, à minuit. */
  month: number;
  entries: HistoryEntry[];
}

/** Les plus récentes d'abord, par mois. Les séances sans date restent à la fin. */
export function byMonth(entries: readonly HistoryEntry[]): {
  months: HistoryMonth[];
  undated: HistoryEntry[];
} {
  const dated = entries
    .filter((entry): entry is HistoryEntry & { start: number } => entry.start !== null)
    .sort((a, b) => b.start - a.start);
  const months: HistoryMonth[] = [];
  for (const entry of dated) {
    const date = new Date(entry.start);
    const month = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    const last = months.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else months.push({ month, entries: [entry] });
  }
  return { months, undated: entries.filter((entry) => entry.start === null) };
}

/** Période couverte par la page lue, pas par tout l'historique. */
export function pageSpan(entries: readonly HistoryEntry[]): { from: number; to: number } | undefined {
  const times = entries.map(({ start }) => start).filter((time): time is number => time !== null);
  return times.length ? { from: Math.min(...times), to: Math.max(...times) } : undefined;
}

/** Durée réelle si le serveur l'a mesurée, sinon la durée prévue. */
export function lasted({ startedAt, endedAt, durationMinutes }: HistoryEntry):
  | { minutes: number; measured: boolean }
  | undefined {
  if (startedAt !== undefined && endedAt !== undefined && endedAt > startedAt) {
    return { minutes: Math.max(1, Math.round((endedAt - startedAt) / 60_000)), measured: true };
  }
  return durationMinutes && durationMinutes > 0
    ? { minutes: durationMinutes, measured: false }
    : undefined;
}
