import type { WalletPart } from './financeRules';

/** Codes levés par la lecture des finances. Aucun message du serveur n'est affiché. */
const errors = {
  denied: 'Cette page n’est pas accessible avec ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type FinanceError = keyof typeof errors;

/** Une lecture annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toFinanceError = (reason: unknown): FinanceError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as FinanceError)
    : 'unavailable';
};

export const financeErrorMessage = (error: FinanceError): string => errors[error];

export const partText: Record<WalletPart, { label: string; detail?: string }> = {
  available: { label: 'Disponible' },
  pending: { label: 'En attente', detail: 'Séances à venir ou paiements récents' },
  requested: { label: 'Retraits demandés', detail: 'Versement pas encore confirmé' },
  withdrawn: { label: 'Déjà versé' },
};
