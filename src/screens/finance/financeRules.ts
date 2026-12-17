/** Mêmes formes que celles du service. Les montants sont du texte : aucun calcul d'argent ici. */
export interface MonthSummary {
  /** AAAA-MM */
  month: string;
  gross: string;
  commission: string;
  net: string;
  currency: string;
}

export interface Wallet {
  available: string;
  pending: string;
  requested: string;
  withdrawn: string;
  total: string;
  currency: string;
}

export interface Operation {
  id: number;
  time: number;
  purpose: string;
  status: string;
  gross: string;
  /** Connu seulement pour un paiement réussi. */
  net: string | null;
  currency: string;
}

export interface Earnings {
  /** `null` : non lu. Ce n'est jamais zéro. */
  summary: MonthSummary | null;
  wallet: Wallet | null;
  rows: readonly Operation[] | null;
  page: number;
  more: boolean;
  /** Des lignes illisibles ont été écartées. */
  partial: boolean;
}

export interface Claim {
  id: number;
  reference: string;
  time: number;
  reason: string;
  status: string;
  /** Montant suivi du code de la monnaie, « 5000 XOF ». */
  claimed: string | null;
  recovered: string | null;
}

export interface Claims {
  rows: readonly Claim[];
  page: number;
  more: boolean;
  partial: boolean;
}

export const unit = (currency: string): string => (currency === 'XOF' ? 'F CFA' : currency);

/** « 12500.5 » et « XOF » deviennent « 12 500,50 F CFA ». */
export function amount(value: string, currency: string): string {
  const [whole = '', cents] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const decimals = cents && Number(cents) ? `,${cents.padEnd(2, '0')}` : '';
  return `${grouped}${decimals} ${unit(currency)}`;
}

/** Un texte inattendu reste affiché tel quel. */
export function claimAmount(text: string): string {
  const [, value, currency] = /^(\d+(?:\.\d{1,2})?) ([A-Z]{3})$/.exec(text) ?? [];
  return value && currency ? amount(value, currency) : text;
}

const PARTS = ['available', 'pending', 'requested', 'withdrawn'] as const;
export type WalletPart = (typeof PARTS)[number];

/** Parts non nulles du portefeuille, pour la barre. Les montants affichés restent ceux du serveur. */
export const shares = (wallet: Wallet): { part: WalletPart; weight: number }[] =>
  PARTS.map((part) => ({ part, weight: Number(wallet[part]) })).filter(({ weight }) => weight > 0);

/** « décembre 2026 » */
export function monthName(month: string): string {
  const [year, number] = month.split('-').map(Number);
  if (!year || !number) return month;
  return new Date(year, number - 1, 1).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
}

export const dateName = (time: number): string =>
  new Date(time).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Réclamation encore entre les mains de l'équipe. */
export const isOpenClaim = (status: string): boolean =>
  status === 'Ouverte' || status === 'En cours';
