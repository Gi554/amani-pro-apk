/** Codes levés par les notifications. Aucun message du serveur n'est affiché. */
const errors = {
  'notice-check': 'La lecture n’est pas confirmée. Actualisez la liste.',
  'notice-settings': 'Ce réglage n’est pas confirmé. Relisez vos réglages avant de recommencer.',
  denied: 'Cette page n’est pas accessible avec ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type NoticeError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toNoticeError = (reason: unknown): NoticeError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as NoticeError)
    : 'unavailable';
};

export const noticeErrorMessage = (error: NoticeError): string => errors[error];
