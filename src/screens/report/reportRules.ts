/** Motifs envoyés par le service, tels quels. En ajouter un demande de changer aussi le service. */
export const reportReasons = [
  { value: 'Harcèlement ou menace', label: 'Harcèlement ou menace' },
  { value: 'Contenu inapproprié', label: 'Contenu inapproprié' },
] as const;

export type ReportReason = (typeof reportReasons)[number]['value'];

/** Message reçu que l'on signale, déjà lu dans la conversation. */
export interface ReportedMessage {
  id: string;
  /** Pseudonyme. Absent : « Personne suivie ». */
  author?: string;
  text: string;
  time: number;
}

/** Codes levés par l'envoi. Aucun message du serveur n'est affiché. */
const errors = {
  'report-sent': 'Vous avez déjà signalé ce message.',
  'report-unknown':
    'La réponse n’est pas arrivée. Votre signalement est peut-être enregistré. Pour éviter un doublon, il ne sera pas renvoyé.',
  'chat-access': 'Ce message n’est plus accessible, ou il a changé. Actualisez la conversation.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ReportError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toReportError = (reason: unknown): ReportError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as ReportError)
    : 'unavailable';
};

export const reportErrorMessage = (error: ReportError): string => errors[error];

/** Après ces réponses, un nouvel envoi serait inutile ou ferait un doublon. */
export type ReportStop = Extract<ReportError, 'report-sent' | 'report-unknown' | 'chat-access'>;

export const stopOf = (error?: ReportError): ReportStop | undefined =>
  error === 'report-sent' || error === 'report-unknown' || error === 'chat-access'
    ? error
    : undefined;

export const stopTitle: Record<ReportStop, string> = {
  'report-sent': 'Message déjà signalé',
  'report-unknown': 'Signalement non confirmé',
  'chat-access': 'Message indisponible',
};
