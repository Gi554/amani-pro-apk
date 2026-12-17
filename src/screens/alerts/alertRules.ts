export interface DistressAlert {
  id: number;
  /** Instant de l'envoi, en millisecondes. */
  time: number;
  /** Transmise après une première attente sans réponse. */
  escalated: boolean;
  /** Pseudonyme, quand il est connu. Jamais le nom. */
  label?: string;
}

export interface AlertDesk {
  /** Alertes en attente à la dernière lecture. */
  items: readonly DistressAlert[];
  /**
   * Réponse du serveur à une prise en charge. Porte le numéro de l'alerte :
   * la réponse donnée pour l'une ne doit jamais s'afficher sur une autre.
   */
  receipt?: { id: number; result: 'mine' | 'other' | 'unknown' };
}

export type AlertStanding =
  | 'pending'
  /** Le serveur confirme votre prise en charge. */
  | 'mine'
  /** Le serveur confirme celle d'un autre accompagnant. */
  | 'other'
  /** Le serveur n'a pas confirmé votre demande. */
  | 'unknown'
  /** N'est plus en attente, sans que vous ayez répondu. */
  | 'gone'
  /** N'est plus en attente, après une demande restée sans confirmation : peut-être la vôtre. */
  | 'unsure';

/** Où en est une alerte, d'après ce que l'on savait déjà et la dernière lecture. */
export function nextStanding(
  previous: AlertStanding,
  desk: AlertDesk | undefined,
  id: number,
): AlertStanding {
  // Une confirmation du serveur reste vraie quand l'alerte quitte la liste.
  if (previous === 'mine' || previous === 'other' || !desk) return previous;
  if (desk.receipt?.id === id) return desk.receipt.result;
  if (desk.items.some((item) => item.id === id)) return 'pending';
  return previous === 'unknown' || previous === 'unsure' ? 'unsure' : 'gone';
}

/** Le rouge reste tant que la personne attend peut-être quelqu'un. */
export const isUrgent = (standing: AlertStanding): boolean =>
  standing === 'pending' || standing === 'unknown' || standing === 'unsure';

/** La plus ancienne d'abord : c'est elle qui attend depuis le plus longtemps. */
export const longestFirst = (items: readonly DistressAlert[]): DistressAlert[] =>
  [...items].sort((a, b) => a.time - b.time);
