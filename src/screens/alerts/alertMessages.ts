import type { AlertStanding } from './alertRules';

/** Codes levés par les alertes. Aucun message du serveur n'est affiché. */
const errors = {
  'alert-refresh': 'Cette alerte a peut-être changé. Vérifiez-la avant de répondre.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez un instant, puis réessayez.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez.',
  unavailable: 'Le service ne répond pas. Réessayez.',
} as const;

export type AlertError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toAlertError = (reason: unknown): AlertError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as AlertError)
    : 'unavailable';
};

export const alertErrorMessage = (error: AlertError): string => errors[error];

export const alertName = (label?: string): string => label?.trim() || 'Personne en détresse';

/** Textes à faire valider par l'équipe avant l'activation des alertes. */
export const standingText = {
  pending: {
    title: 'Une personne demande de l’aide',
    message: 'Sans réponse, l’alerte peut être transmise à un autre accompagnant.',
  },
  mine: {
    title: 'Vous prenez en charge cette alerte',
    message: 'La personne attend votre message ou votre appel. Contactez-la maintenant.',
  },
  other: {
    title: 'Cette alerte est déjà prise en charge',
    message: 'Un autre accompagnant a répondu. Vous n’avez rien à faire pour cette alerte.',
  },
  unknown: {
    title: 'Prise en charge non confirmée',
    message: 'La confirmation n’est pas arrivée. L’alerte est peut-être encore en attente.',
  },
  gone: {
    title: 'Cette alerte n’est plus en attente',
    message: 'Elle a reçu une réponse ou elle a expiré.',
  },
  unsure: {
    title: 'Vous avez peut-être cette alerte en charge',
    message:
      'Elle n’est plus en attente, mais votre réponse n’a pas été confirmée. Dans le doute, contactez cette personne.',
  },
} as const satisfies Record<AlertStanding, { title: string; message: string }>;

export const confirmText = {
  title: 'Prendre cette alerte en charge ?',
  message: 'La personne sera prévenue que vous répondez. Vous devrez la contacter tout de suite.',
} as const;

export const pendingCount = (count: number): string =>
  count === 0
    ? 'Aucune alerte en attente'
    : count === 1
      ? '1 alerte en attente'
      : `${count} alertes en attente`;
