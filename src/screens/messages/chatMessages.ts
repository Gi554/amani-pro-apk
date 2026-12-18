import type { Attempt, Role } from './chatRules';

/** Codes levés par la messagerie. Aucun message du serveur n'est affiché. */
const errors = {
  'chat-access': 'Vous n’avez plus accès à cette conversation. Le suivi a pu prendre fin.',
  'chat-check': 'L’envoi n’est pas confirmé. Vérifiez la conversation avant de renvoyer.',
  'chat-empty': 'Écrivez un message avant de l’envoyer.',
  document: 'Ce fichier ne peut pas être envoyé. Choisissez-en un autre.',
  file: 'Format ou taille non acceptés. Image : 5 Mo. Audio, PDF ou texte : 10 Mo. Vidéo : 25 Mo.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ChatError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toChatError = (reason: unknown): ChatError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as ChatError)
    : 'unavailable';
};

export const chatErrorMessage = (error: ChatError): string => errors[error];

export const recorderMessage = {
  permission: 'Accès au micro refusé. Autorisez-le dans les réglages du téléphone.',
  capture: 'L’enregistrement a échoué. Réessayez dans un instant.',
} as const;

/** Ce qu'on dit d'un envoi incertain après relecture, selon ce qui était envoyé. */
export const attemptText = {
  text: {
    found: 'Un message identique apparaît dans la conversation.',
    missing: 'Ce message n’apparaît pas dans la conversation. Vérifiez avant de le renvoyer.',
    clear: 'Effacer le brouillon',
  },
  file: {
    found: 'Une nouvelle pièce jointe du même type apparaît. Vérifiez-la avant de retirer la vôtre.',
    missing: 'Cette pièce jointe n’apparaît pas dans la conversation. Vérifiez avant de la renvoyer.',
    clear: 'Retirer la pièce jointe',
  },
  voice: {
    found: 'Un nouveau vocal apparaît. Écoutez-le avant de supprimer votre enregistrement.',
    missing: 'Ce vocal n’apparaît pas dans la conversation. Vérifiez avant de le renvoyer.',
    clear: 'Supprimer le vocal',
  },
} as const satisfies Record<Attempt['kind'], unknown>;

export const peopleLink = {
  PROFESSIONAL: 'Voir mes patients',
  VOLUNTEER: 'Voir les personnes',
} as const satisfies Record<Role, string>;
