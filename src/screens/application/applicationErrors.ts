/** Codes levés par le suivi du dossier. Aucun message du serveur n'est affiché. */
const messages = {
  title: 'Donnez un nom de 2 à 100 caractères, sans point ni lien.',
  duplicate: 'Un document porte déjà ce nom. Vérifiez la liste avant un nouvel envoi.',
  document: 'Ce document n’a pas été accepté. Vérifiez son format et sa taille.',
  list: 'La liste des documents est indisponible. Actualisez-la avant d’en ajouter un.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ApplicationError = keyof typeof messages;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toApplicationError = (reason: unknown): ApplicationError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(messages, reason)
    ? (reason as ApplicationError)
    : 'unavailable';
};

export const applicationErrorMessage = (error: ApplicationError): string => messages[error];
