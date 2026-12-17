/** Motifs acceptés pour une opération. Un versement non reçu se signale autrement. */
export const claimReasons = [
  { value: 'WRONG_AMOUNT', label: 'Le montant est incorrect' },
  { value: 'COMMISSION', label: 'La commission est à revoir' },
  { value: 'DOUBLE_CHARGE', label: 'Le paiement apparaît deux fois' },
  { value: 'SESSION_NOT_HELD', label: 'La séance n’a pas eu lieu' },
  { value: 'CONNECTION_ISSUE', label: 'La connexion a empêché la séance' },
  { value: 'OTHER', label: 'Un autre problème' },
] as const;

export type ClaimReason = (typeof claimReasons)[number]['value'];

/** Demande relue et confirmée, dans la forme attendue par le service. */
export interface ClaimRequest {
  operation: number;
  reason: ClaimReason;
  amount: string;
  description: string;
}

export interface ClaimDraft {
  reason: ClaimReason | '';
  amount: string;
  description: string;
}

export type ClaimProblem = 'reason' | 'amount' | 'description';

/** `amount` est le montant déjà lu, ou rien s'il est illisible. */
export function checkClaim(
  operation: number,
  draft: ClaimDraft,
  amount: string | undefined,
): { request: ClaimRequest } | { problems: ClaimProblem[] } {
  const description = draft.description.trim();
  const problems: ClaimProblem[] = [];
  if (!draft.reason) problems.push('reason');
  if (!amount) problems.push('amount');
  if (draft.reason === 'OTHER' && !description) problems.push('description');
  if (problems.length || !draft.reason || !amount) return { problems };
  return { request: { operation, reason: draft.reason, amount, description } };
}

export const reasonLabel = (reason: ClaimReason): string =>
  claimReasons.find(({ value }) => value === reason)?.label ?? '';

export const claimProblem: Record<ClaimProblem, string> = {
  reason: 'Choisissez ce qui ne va pas.',
  amount: 'Écrivez un montant supérieur à zéro, par exemple 5 000.',
  description: 'Expliquez le problème en quelques mots.',
};

/** Codes levés par l'envoi. Aucun message du serveur n'est affiché. */
const errors = {
  'claim-invalid': 'La réclamation a été refusée. Vérifiez le motif et le montant.',
  'claim-changed': 'Cette opération a changé. Relisez vos revenus avant de continuer.',
  'claim-existing': 'Une réclamation est déjà ouverte pour cette opération.',
  'claim-check': 'La réponse n’est pas arrivée. Votre réclamation est peut-être enregistrée.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ClaimError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toClaimError = (reason: unknown): ClaimError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as ClaimError)
    : 'unavailable';
};

export const claimErrorMessage = (error: ClaimError): string => errors[error];

/** Après ces erreurs, un nouvel envoi serait inutile ou ferait un doublon. */
export type ClaimStop = Extract<ClaimError, 'claim-changed' | 'claim-existing' | 'claim-check'>;

export const stopOf = (error?: ClaimError): ClaimStop | undefined =>
  error === 'claim-changed' || error === 'claim-existing' || error === 'claim-check'
    ? error
    : undefined;
