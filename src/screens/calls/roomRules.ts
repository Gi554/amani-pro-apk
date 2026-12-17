export type Media = 'audio' | 'video';
export type Device = 'audio' | 'video';

export type RoomPhase =
  | 'ready'
  /** Sonne, ou attend une réponse. */
  | 'calling'
  /** Appel accepté, le son n'est pas encore établi. */
  | 'answered'
  | 'connected'
  /** Le réseau faiblit, l'appel n'est pas encore coupé. */
  | 'unstable'
  /** Coupé. Micro et caméra éteints, retour volontaire possible. */
  | 'paused'
  /** Fin de séance demandée, réponse attendue. */
  | 'closing'
  /** Fin de séance confirmée par le serveur. */
  | 'finished'
  /** Appel terminé, sans confirmation que la séance est close. */
  | 'ended'
  | 'failed'
  /** Fin de séance demandée, sans réponse. */
  | 'unknown';

const settled: ReadonlySet<RoomPhase> = new Set([
  'closing', 'finished', 'ended', 'failed', 'unknown',
]);

/**
 * Suite d'un événement du moteur d'appel. `answered` revient à chaque lecture du serveur :
 * il ne doit jamais remplacer un appel déjà établi ou en pause.
 */
export function nextPhase(phase: RoomPhase, event: string): RoomPhase {
  if (settled.has(phase)) return phase;
  const joined = phase === 'connected' || phase === 'unstable';
  switch (event) {
    case 'connected':
    case 'paused':
    case 'ended':
    case 'failed':
      return event;
    case 'answered':
      return joined || phase === 'paused' ? phase : 'answered';
    case 'disconnected':
      return joined ? 'unstable' : phase;
    case 'new':
    case 'connecting':
      return phase === 'ready' ? 'calling' : phase;
    default:
      return phase;
  }
}

export const inRoom = (phase: RoomPhase): boolean =>
  ['calling', 'answered', 'connected', 'unstable', 'closing'].includes(phase);

/** Micro et caméra ne s'ouvrent que dans un appel établi. */
export const canToggle = (phase: RoomPhase): boolean =>
  phase === 'connected' || phase === 'unstable';

/** « moins d'une minute », « 12 minutes », « 1 heure 5 minutes ». */
export function spokenLength(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return 'moins d’une minute';
  const unit = (value: number, word: string) => `${value} ${word}${value > 1 ? 's' : ''}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? unit(hours, 'heure') : '', rest ? unit(rest, 'minute') : '']
    .filter(Boolean)
    .join(' ');
}
