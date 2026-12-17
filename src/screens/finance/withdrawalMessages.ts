import type { Network, WithdrawalStatus } from './withdrawalRules';

export const networks: readonly { value: Network; label: string }[] = [
  { value: 'MTN', label: 'MTN' },
  { value: 'MOOV', label: 'Moov' },
  { value: 'CELTIIS', label: 'Celtiis' },
];

export const networkName = (network: string): string =>
  networks.find(({ value }) => value === network.toUpperCase())?.label ?? network;

/** Codes levés par l'envoi, quand il est certain que rien n'a été enregistré. */
const errors = {
  'payout-refused': 'La demande a été refusée. Vérifiez le montant disponible et le numéro.',
  denied: 'Les retraits ne sont pas ouverts pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. La demande n’est pas partie.',
} as const;

export type WithdrawalError = keyof typeof errors;

export const withdrawalErrorMessage = (error: WithdrawalError): string => errors[error];

/** « Versé » vient de l'équipe Amani. Une demande enregistrée n'est pas un versement. */
export const statusText: Record<WithdrawalStatus, { label: string; detail: string }> = {
  REQUESTED: { label: 'En attente', detail: 'L’équipe Amani doit encore la traiter.' },
  PAID: { label: 'Versé', detail: 'L’équipe Amani a fait le versement.' },
  REJECTED: { label: 'Refusé', detail: 'Le montant n’a pas été versé.' },
  UNKNOWN: { label: 'État inconnu', detail: 'Actualisez la liste.' },
};
