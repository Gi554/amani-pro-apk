/** Codes levés par la session. Les écrans les traduisent : aucun message du serveur n'est affiché. */
const messages = {
  credentials: 'Adresse ou mot de passe incorrect. Vérifiez les deux, puis réessayez.',
  email: 'Saisissez une adresse e-mail valide.',
  code: 'Code incorrect ou expiré.',
  'reset-code': 'Code incorrect ou expiré.',
  password: 'Choisissez au moins 8 caractères, sans espace au début ni à la fin.',
  mismatch: 'Les deux mots de passe sont différents.',
  denied: 'Ce compte n’a pas accès à Amani Pro. Vérifiez l’adresse utilisée.',
  limited: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
  offline: 'Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  locked: 'Le déverrouillage a été annulé ou n’est pas disponible sur ce téléphone.',
  expired: 'Votre session a expiré. Déverrouillez l’espace, puis vérifiez ce qui a été enregistré.',
  unconfirmed:
    'L’envoi du justificatif n’est pas confirmé. Déverrouillez, puis vérifiez les pièces reçues avant de réessayer.',
  'save-unknown':
    'La modification du profil n’est pas confirmée. Déverrouillez, puis vérifiez votre profil.',
  storage: 'La déconnexion n’est pas confirmée. Réessayez avant de changer de compte.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type AuthError = keyof typeof messages;

/**
 * Un code inconnu devient « Le service ne répond pas ». Une demande annulée ou déjà en cours
 * n'est pas une erreur à montrer.
 */
export const toAuthError = (reason: unknown): AuthError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(messages, reason)
    ? (reason as AuthError)
    : 'unavailable';
};

export const authErrorMessage = (error: AuthError): string => messages[error];

/** La saisie n'est pas en cause : inutile de la faire retaper. */
export const isConnectionError = (error?: AuthError): boolean =>
  error === 'offline' || error === 'timeout';
