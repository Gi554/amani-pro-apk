export type Role = 'PROFESSIONAL' | 'VOLUNTEER';

export interface InboxThread {
  id: string;
  /** `null` quand le serveur ne donne pas le nombre. */
  unread: number | null;
  /** Pseudonyme. Absent, la conversation garde un repère court. */
  label?: string;
  /** Ce qui attend sur ce téléphone, sans être envoyé. */
  waiting?: 'draft' | 'file';
}

export interface InboxPage {
  threads: readonly InboxThread[];
  page: number;
  more: boolean;
}

export interface ChatMessage {
  id: string;
  mine: boolean;
  audio: boolean;
  attachment?: 'IMAGE' | 'FILE' | 'VIDEO';
  body: string;
  /** Instant en millisecondes. */
  time: number;
}

export interface Chat {
  thread: { id: string };
  label: string;
  /** Du plus ancien au plus récent. */
  messages: readonly ChatMessage[];
}

export interface ChatFile {
  name: string;
  /** Type MIME. */
  type: string;
  /** Taille en octets. */
  size: number;
  /** Adresse locale, pour l'aperçu d'une image. */
  uri?: string;
}

/** Mêmes états que l'enregistreur. */
export type RecorderState =
  | { phase: 'idle' | 'permission' | 'recording' | 'finishing' }
  | { phase: 'ready' | 'sending'; clip: { durationMs: number } }
  | { phase: 'error'; reason: 'permission' | 'capture' };

export const threadName = ({ id, label }: Pick<InboxThread, 'id' | 'label'>): string =>
  label?.trim() || `Conversation ${id.slice(0, 4)}`;

export function threadDetail({ unread, waiting }: InboxThread): string {
  if (waiting === 'file') return 'Pièce jointe à confirmer';
  if (unread) return unread === 1 ? '1 message non lu' : `${unread} messages non lus`;
  if (waiting === 'draft') return 'Brouillon à terminer';
  return unread === 0 ? 'Tout est lu' : 'Ouvrir la conversation';
}

export interface ChatDay {
  /** Minuit, à l'heure du téléphone. */
  day: number;
  messages: ChatMessage[];
}

export function byDay(messages: readonly ChatMessage[]): ChatDay[] {
  const days: ChatDay[] = [];
  for (const message of messages) {
    const day = new Date(message.time).setHours(0, 0, 0, 0);
    const last = days.at(-1);
    if (last?.day === day) last.messages.push(message);
    else days.push({ day, messages: [message] });
  }
  return days;
}

/** Ce qu'on a tenté d'envoyer, et ce que la conversation contenait juste avant. */
export interface Attempt {
  kind: 'text' | 'file' | 'voice';
  text: string;
  before: ReadonlySet<string>;
  media?: ChatMessage['attachment'] | 'AUDIO';
}

export const attemptOf = (
  kind: Attempt['kind'],
  messages: readonly ChatMessage[],
  text = '',
  mime?: string,
): Attempt => ({
  kind, text: text.trim(),
  media: kind !== 'file' || !mime ? undefined : mime.startsWith('image/') ? 'IMAGE'
    : mime.startsWith('video/') ? 'VIDEO' : mime.startsWith('audio/') ? 'AUDIO' : 'FILE',
  before: new Set(messages.map(({ id }) => id)),
});

/**
 * Après un envoi sans réponse. `found` : le message est dans la conversation.
 * `missing` : une nouvelle lecture ne le montre pas. `unknown` : il faut relire.
 */
export function verdictOf(
  { kind, text, before, media }: Attempt,
  messages: readonly ChatMessage[],
  reread: boolean,
): 'found' | 'missing' | 'unknown' {
  const found = messages.some(
    (message) =>
      message.mine &&
      !before.has(message.id) &&
      (kind === 'text' ? !message.audio && !message.attachment && message.body.trim() === text
          : kind === 'voice' || media === 'AUDIO' ? message.audio
          : !!media && message.attachment === media),
  );
  return found ? 'found' : reread ? 'missing' : 'unknown';
}

/** « 0:42 ». */
export function duration(ms: number): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  return `${Math.floor(total / 60)}:${`${total % 60}`.padStart(2, '0')}`;
}

/** « 1 minute 5 secondes », pour le lecteur d'écran. */
export function spokenDuration(ms: number): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  const unit = (value: number, word: string) => (value ? `${value} ${word}${value > 1 ? 's' : ''}` : '');
  return (
    [unit(Math.floor(total / 60), 'minute'), unit(total % 60, 'seconde')].filter(Boolean).join(' ') ||
    '0 seconde'
  );
}
