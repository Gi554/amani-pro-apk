/** Mêmes formes que l'agenda renvoyé par le service. */
export type AgendaKind = 'slots' | 'consultations';

export interface AgendaEntry {
  id: number;
  /** Statut du serveur. Créneau : `AVAILABLE`, `BOOKED`, `CANCELLED`. */
  code: string;
  start: number | null;
  end: number | null;
  /** Libellé affiché : Vidéo, Audio, Messages. Vide pour un créneau. */
  mode: string;
  /** Pseudonyme, quand il est connu. */
  label?: string;
}

export interface AgendaPage {
  kind: AgendaKind;
  page: number;
  next: boolean;
  partial: boolean;
  entries: readonly AgendaEntry[];
}

export type MeetingAction = 'confirm' | 'cancel' | 'start' | 'complete';
export type MeetingChange =
  | { action: MeetingAction; id: number }
  | { action: 'reschedule'; id: number; slotId: number };
export type SlotChange =
  | { action: 'create'; start: number; end: number }
  | { action: 'edit'; id: number; start: number; end: number }
  | { action: 'remove'; id: number };
export type AgendaDone = MeetingChange['action'] | SlotChange['action'];

export type Role = 'PROFESSIONAL' | 'VOLUNTEER';

const MINUTE = 60_000;
/** Avant cette avance, démarrer n'est pas mis en avant. */
const EARLY = 15 * MINUTE;

const statuses = {
  REQUESTED: 'À confirmer',
  SCHEDULED: 'Planifié',
  CONFIRMED: 'Confirmé',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminé',
  CANCELLED: 'Annulé',
  NO_SHOW: 'Absence',
  AVAILABLE: 'Libre',
  BOOKED: 'Réservé',
} as const;

export const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

export const statusLabel = (code: string): string =>
  Object.hasOwn(statuses, code) ? statuses[code as keyof typeof statuses] : 'Statut inconnu';

/** Aspect d'un bloc : attend une réponse, en cours, réservé, libre ou clos. */
export type Look = 'wait' | 'live' | 'set' | 'free' | 'closed';

export function lookOf({ code, start }: AgendaEntry, now: number): Look {
  if (code === 'IN_PROGRESS') return 'live';
  if (code === 'REQUESTED') return 'wait';
  if (code === 'AVAILABLE') return start !== null && start > now ? 'free' : 'closed';
  return ['SCHEDULED', 'CONFIRMED', 'BOOKED'].includes(code) ? 'set' : 'closed';
}

/** Un créneau réservé, retiré ou passé ne se modifie plus. */
export const canEditSlot = (entry: AgendaEntry, now: number): boolean =>
  lookOf(entry, now) === 'free';

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] as const;
const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre',
  'octobre', 'novembre', 'décembre',
] as const;

const SHORT_MONTHS = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
] as const;

/** Minuit, à l'heure du téléphone. */
export const startOfDay = (time: number): number => new Date(time).setHours(0, 0, 0, 0);

/** Passe par le calendrier : un jour de changement d'heure ne dure pas 24 heures. */
export const addDays = (day: number, count: number): number => {
  const date = new Date(day);
  return date.setDate(date.getDate() + count);
};

/** « Hier », « Aujourd'hui », « Demain » ou « Jeudi 17 décembre ». L'année n'est dite que si elle change. */
export function dayName(time: number, now: number): string {
  const day = startOfDay(time);
  const today = startOfDay(now);
  if (day === today) return 'Aujourd’hui';
  if (day === addDays(today, 1)) return 'Demain';
  if (day === addDays(today, -1)) return 'Hier';
  return fullDate(time, now);
}

export function fullDate(time: number, now: number): string {
  const date = new Date(time);
  const name = DAYS[date.getDay()] ?? '';
  const number = date.getDate() === 1 ? '1er' : `${date.getDate()}`;
  const year = date.getFullYear() === new Date(now).getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${number} ${MONTHS[date.getMonth()]}${year}`;
}

export const shortDay = (time: number) => {
  const date = new Date(time);
  return {
    name: (DAYS[date.getDay()] ?? '').slice(0, 3),
    number: `${date.getDate()}`,
    month: SHORT_MONTHS[date.getMonth()] ?? '',
  };
};

export interface AgendaDay {
  /** `null` : date à préciser. */
  day: number | null;
  entries: AgendaEntry[];
}

export function byDay(entries: readonly AgendaEntry[]): AgendaDay[] {
  const days = new Map<number | null, AgendaEntry[]>();
  const sorted = [...entries].sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity) || 0);
  for (const entry of sorted) {
    const day = entry.start === null ? null : startOfDay(entry.start);
    const list = days.get(day);
    if (list) list.push(entry);
    else days.set(day, [entry]);
  }
  return [...days].map(([day, list]) => ({ day, entries: list }));
}

/** Créneaux vers lesquels un rendez-vous peut être déplacé. */
export const freeSlots = (entries: readonly AgendaEntry[], now: number): AgendaEntry[] =>
  entries.filter((entry) => canEditSlot(entry, now));

export type MeetingStep = MeetingAction | 'move';

/** Actions permises par le statut. La première est mise en avant si `lead` est vrai. */
export function meetingSteps(
  { code, start }: AgendaEntry,
  now: number,
): { lead: boolean; steps: MeetingStep[] } {
  const due = start === null || start - EARLY <= now;
  if (code === 'IN_PROGRESS') return { lead: true, steps: ['complete'] };
  if (code === 'CONFIRMED') return { lead: due, steps: ['start', 'move', 'cancel'] };
  if (code !== 'REQUESTED' && code !== 'SCHEDULED') return { lead: false, steps: [] };
  const steps: MeetingStep[] = start === null ? [] : ['confirm'];
  if (due) steps.push('start');
  return { lead: start !== null, steps: [...steps, 'move', 'cancel'] };
}

/** Heure tapée librement : 9, 9h30, 09:30, 0930. Donne les minutes depuis minuit. */
export function parseTime(text: string): number | undefined {
  const compact = text.replace(/\s/g, '').toLowerCase();
  const match = /^(\d{1,2})(?:[h:.](\d{2})?)?$/.exec(compact) ?? /^(\d{1,2})(\d{2})$/.exec(compact);
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

export const timeText = (time: number): string => {
  const date = new Date(time);
  return `${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
};

export interface SlotDraft {
  /** Minuit du jour choisi. */
  day: number;
  time: string;
  minutes: number;
}

export type SlotProblem = 'time' | 'past';

export function slotTimes(
  { day, time, minutes }: SlotDraft,
  now: number,
): { start: number; end: number } | { problem: SlotProblem } {
  const parsed = parseTime(time);
  if (parsed === undefined) return { problem: 'time' };
  const start = new Date(day).setHours(Math.floor(parsed / 60), parsed % 60, 0, 0);
  // Une heure sautée au changement d'heure ne doit pas être publiée à une autre heure.
  if (new Date(start).getHours() !== Math.floor(parsed / 60)) return { problem: 'time' };
  if (start <= now) return { problem: 'past' };
  return { start, end: start + minutes * MINUTE };
}

export const DURATIONS = [30, 45, 60, 90] as const;

export const durationText = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${minutes} min`;
  return rest ? `${hours} h ${String(rest).padStart(2, '0')}` : `${hours} h`;
};
