import type { ChatMode, PriceProblem } from './pricingRules';

/** Codes levés par l'enregistrement. Aucun message du serveur n'est affiché. */
const errors = {
  price: 'Le serveur a refusé ce prix. Vérifiez-le, puis réessayez.',
  promotion: 'La promotion est refusée. Vérifiez le prix réduit et le dernier jour.',
  conflict: 'Vos conditions ont changé entre-temps. Vérifiez-les avant de les modifier.',
  unchanged: 'Rien n’a changé.',
  denied: 'Cette modification n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Vérifiez vos conditions.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type PricingError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toPricingError = (reason: unknown): PricingError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as PricingError)
    : 'unavailable';
};

export const pricingErrorMessage = (error: PricingError): string => errors[error];

export const priceProblem: Record<PriceProblem, string> = {
  normal: 'Écrivez un prix supérieur à zéro, par exemple 10 000.',
  price: 'Écrivez le prix réduit, par exemple 8 000.',
  lower: 'Le prix réduit doit être plus bas que le prix normal.',
  day: 'Choisissez un jour à venir.',
};

/** Le montant est fixé par la plateforme : il n'est pas affirmé ici. */
export const chatText: Record<ChatMode, { label: string; detail: string }> = {
  FREE: {
    label: 'Toujours gratuits',
    detail: 'Les personnes vous écrivent sans limite et sans payer.',
  },
  FREEMIUM: {
    label: 'Gratuits au début, puis payants',
    detail: 'Après les premiers messages, la personne paie. Amani fixe ce montant.',
  },
};
