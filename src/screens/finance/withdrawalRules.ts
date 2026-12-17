export type Network = 'MTN' | 'MOOV' | 'CELTIIS';

export interface WithdrawalDraft {
  amount: string;
  number: string;
  network: Network | '';
}

/** Demande relue et confirmée, prête pour le service. */
export interface WithdrawalRequest {
  /** Montant entier, en chiffres. */
  amount: string;
  /** Dix chiffres, sans indicatif. */
  number: string;
  network: Network;
}

export type WithdrawalStatus = 'REQUESTED' | 'PAID' | 'REJECTED' | 'UNKNOWN';

export interface Withdrawal {
  id: number;
  time: number;
  amount: string;
  currency: string;
  status: WithdrawalStatus;
  number: string;
  /** Nom du réseau tel que le serveur l'a enregistré. */
  network?: string;
  /** Référence du versement, une fois fait. */
  reference?: string;
}

export interface Withdrawals {
  rows: readonly Withdrawal[];
  page: number;
  more: boolean;
  /** Des lignes illisibles ont été écartées. */
  partial: boolean;
}

export type DraftProblem = 'amount' | 'minimum' | 'available' | 'number' | 'network';

/** Francs entiers que l'on peut demander. Les centimes restent sur le solde. */
export const wholeAmount = (value: string): number => {
  const whole = Math.floor(Number(value));
  return Number.isSafeInteger(whole) && whole > 0 ? whole : 0;
};

/** « 10 000 » ou « 10.000 » valent 10000. Une virgule décimale est refusée. */
export function parseAmount(text: string): number | undefined {
  const clean = text.trim();
  if (!/^\d+$/.test(clean) && !/^\d{1,3}([\s.]\d{3})+$/.test(clean)) return undefined;
  const value = Number(clean.replace(/\D/g, ''));
  return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

/** Numéro du Bénin à dix chiffres, avec ou sans indicatif. */
export function parseNumber(text: string): string | undefined {
  const digits = text
    .trim()
    .replace(/[\s.()-]/g, '')
    .replace(/^(?:\+|00)?229(?=01\d{8}$)/, '');
  return /^01\d{8}$/.test(digits) ? digits : undefined;
}

/** « 01 90 00 00 01 », pour relire un numéro sans se tromper. */
export const spacedNumber = (number: string): string => {
  const known = parseNumber(number);
  return known ? known.replace(/(\d{2})(?=\d)/g, '$1 ') : number;
};

/** Pour une liste : assez pour reconnaître le numéro, pas pour le lire par-dessus l'épaule. */
export const maskedNumber = (number: string): string => number.length >= 2 ? `numéro finissant par ${number.slice(-2)}` : 'numéro indisponible';

export interface Limits {
  available: string;
  /** Minimum du serveur. Inconnu : c'est lui qui refusera. */
  minimum?: string;
}

/** Le serveur garde le dernier mot : ces contrôles évitent seulement un refus prévisible. */
export function checkDraft(
  draft: WithdrawalDraft,
  { available, minimum }: Limits,
): { request: WithdrawalRequest } | { problems: DraftProblem[] } {
  const value = parseAmount(draft.amount);
  const number = parseNumber(draft.number);
  const problems: DraftProblem[] = [];
  if (value === undefined) problems.push('amount');
  else if (value > wholeAmount(available)) problems.push('available');
  else if (minimum !== undefined && value < Number(minimum)) problems.push('minimum');
  if (!draft.network) problems.push('network');
  if (!number) problems.push('number');
  if (problems.length || value === undefined || !number || !draft.network) return { problems };
  return { request: { amount: `${value}`, number, network: draft.network } };
}

/** Le solde permet-il une demande ? */
export const canWithdraw = ({ available, minimum }: Limits): boolean =>
  wholeAmount(available) > 0 && wholeAmount(available) >= Number(minimum ?? 0);
