/** Même forme que la journée renvoyée par le service. */
export interface DayEntry {
  id: number;
  /** Statut du serveur : `CONFIRMED`, `SCHEDULED`, `REQUESTED` ou `IN_PROGRESS`. */
  code: string;
  /** Instants en millisecondes. */
  start: number | null;
  end: number | null;
  /** Libellé affiché : Vidéo, Audio, Messages. */
  mode: string;
  /** Pseudonyme, quand il est connu. */
  label?: string;
}

export interface Day {
  /** Début du lendemain : au-delà, cette journée est passée. */
  until: number;
  /** `null` quand l'agenda n'a pas pu être lu. */
  entries: readonly DayEntry[] | null;
  partial: boolean;
  /** Demandes en attente. `null` quand elles n'ont pas pu être lues. */
  pending: number | null;
  more: boolean;
}

const MINUTE = 60_000;
/** Une séance prévue reste « la prochaine » pendant ce retard. */
const LATE = 15 * MINUTE;

export const isOngoing = (entry: DayEntry): boolean => entry.code === 'IN_PROGRESS';
export const isRequest = (entry: DayEntry): boolean => entry.code === 'REQUESTED';

const timed = (entry: DayEntry): entry is DayEntry & { start: number } => entry.start !== null;

/** Dans l'ordre de la journée. Une entrée sans heure n'a pas sa place sur le fil. */
export const onThread = (entries: readonly DayEntry[]) =>
  entries.filter(timed).sort((a, b) => a.start - b.start);

/** La séance en cours, sinon la prochaine confirmée. Une demande ne compte pas encore. */
export const nextEntry = (entries: readonly DayEntry[], now: number) => {
  const thread = onThread(entries);
  return (
    thread.find(isOngoing) ??
    thread.find((entry) => !isRequest(entry) && entry.start + LATE >= now)
  );
};

/** « 10 h 30 », à l'heure du téléphone. */
export function clock(time: number): string {
  const date = new Date(time);
  return `${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
}

const duration = (minutes: number): string =>
  minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${String(minutes % 60).padStart(2, '0')}` : ''}`;

export function delay(start: number, now: number): string {
  const minutes = Math.ceil((start - now) / MINUTE);
  if (minutes > 0) return `dans ${duration(minutes)}`;
  const late = Math.floor((now - start) / MINUTE);
  return late < 1 ? 'maintenant' : `en retard de ${duration(late)}`;
}

/** « Vidéo, 45 min ». La durée n'est pas toujours connue. */
export function describeEntry({ mode, start, end }: DayEntry): string {
  if (start === null || end === null || end <= start) return mode;
  return `${mode}, ${duration(Math.round((end - start) / MINUTE))}`;
}

/** Mots du métier : un professionnel tient des séances, un référent des entretiens. */
export const wording = {
  PROFESSIONAL: {
    one: 'séance',
    many: 'séances',
    none: 'Aucune autre séance aujourd’hui',
    next: 'Prochaine séance',
    ongoing: 'Séance en cours',
    open: 'Voir la séance',
  },
  VOLUNTEER: {
    one: 'entretien',
    many: 'entretiens',
    none: 'Aucun autre entretien aujourd’hui',
    next: 'Prochain entretien',
    ongoing: 'Entretien en cours',
    open: 'Voir l’entretien',
  },
} as const;

/**
 * Ce qui reste à faire. Les séances terminées ne sont pas transmises : ne pas annoncer un total.
 * Rien n'est affirmé quand la liste est absente, ou vide mais incomplète.
 */
export function daySummary(
  { entries, partial }: Pick<Day, 'entries' | 'partial'>,
  role: keyof typeof wording,
  now: number,
): string | undefined {
  if (!entries) return undefined;
  const words = wording[role];
  const thread = onThread(entries);
  const left = thread.filter(
    (entry) => isOngoing(entry) || (!isRequest(entry) && entry.start + LATE >= now),
  ).length;
  // Une demande à confirmer suffit pour ne pas annoncer une journée finie.
  const asked = thread.some((entry) => isRequest(entry) && entry.start >= now);
  if (!left) return partial || asked ? undefined : words.none;
  return `${partial ? 'Au moins' : 'Encore'} ${left} ${left > 1 ? words.many : words.one} aujourd’hui`;
}

/** `newYear` : pendant la tenue 2027, en janvier seulement. */
export const greeting = (now: number, name?: string, newYear = false): string => {
  if (newYear) return ['Bonne année', name?.trim()].filter(Boolean).join(', ');
  const hour = new Date(now).getHours();
  return [hour >= 18 || hour < 4 ? 'Bonsoir' : 'Bonjour', name?.trim()].filter(Boolean).join(' ');
};

export function ago(time: number, now: number): string {
  const minutes = Math.floor((now - time) / MINUTE);
  return minutes < 1 ? 'à l’instant' : `il y a ${duration(minutes)}`;
}

/** Codes levés par la lecture de la journée. Aucun message du serveur n'est affiché. */
const messages = {
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  denied: 'Cette page n’est pas accessible avec ce compte.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type DayError = keyof typeof messages;

/** Une lecture annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toDayError = (reason: unknown): DayError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(messages, reason)
    ? (reason as DayError)
    : 'unavailable';
};

export const dayErrorMessage = (error: DayError): string => messages[error];
