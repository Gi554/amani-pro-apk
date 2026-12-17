import type { HistoryFilter } from './historyRules';

/** Codes levés par la lecture de l'historique. Aucun message du serveur n'est affiché. */
const errors = {
  denied: 'Cette page n’est pas accessible avec ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type HistoryError = keyof typeof errors;

/** Une lecture annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toHistoryError = (reason: unknown): HistoryError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as HistoryError)
    : 'unavailable';
};

export const historyErrorMessage = (error: HistoryError): string => errors[error];

export const emptyText: Record<HistoryFilter, string> = {
  COMPLETED: 'Les séances terminées s’afficheront ici.',
  CANCELLED: 'Aucune séance annulée.',
  NO_SHOW: 'Aucune absence.',
};

const codes: Record<string, string> = {
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
  NO_SHOW: 'Absence',
};

export const historyStatus = (code: string): string =>
  Object.hasOwn(codes, code) ? codes[code]! : 'Statut inconnu';

/** « Annulée par vous ». Le motif écrit reste hors de l'application. */
export const cancelledText = (by?: 'you' | 'other'): string | undefined =>
  by === 'you' ? 'Annulée par vous' : by === 'other' ? 'Annulée par la personne' : undefined;

export const monthName = (month: number): string => {
  const name = new Date(month).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return name.charAt(0).toLocaleUpperCase('fr') + name.slice(1);
};
