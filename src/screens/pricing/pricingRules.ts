export type PricingRole = 'PROFESSIONAL' | 'VOLUNTEER';
export type ChatMode = 'FREE' | 'FREEMIUM';

/** Même forme que celle du service. Les prix sont du texte, en francs ou dans la monnaie du compte. */
export interface Pricing {
  currency: string;
  normal: string | null;
  /** Prix payé aujourd'hui, promotion comprise. */
  current: string | null;
  promo: string | null;
  until: string | null;
  enabled: boolean;
  /** Promotion en cours en ce moment. */
  active: boolean;
  chat: ChatMode;
}

export type PriceChange =
  | { chat: ChatMode }
  | { normal: string; promotion?: { price: string; until: string } };

export interface PriceDraft {
  normal: string;
  promo: boolean;
  price: string;
  /** Minuit du dernier jour de la promotion. */
  day: number;
}

export type PriceProblem = 'normal' | 'price' | 'lower' | 'day';

/** « 12 000 » devient « 12000.00 ». Zéro et les écritures ambiguës sont refusés. */
export function parsePrice(text: string): string | undefined {
  const clean = text.trim().replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').replace(',', '.');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean) || Number(clean) <= 0) return undefined;
  return Number(clean).toFixed(2);
}

/** Pour un champ : sans centimes inutiles. */
export const plainPrice = (price: string | null): string =>
  price === null ? '' : price.replace(/\.00$/, '');

const startOfDay = (time: number): number => new Date(time).setHours(0, 0, 0, 0);
const endOfDay = (day: number): number => new Date(day).setHours(23, 59, 0, 0);

const DEFAULT_DAYS = 7;

export function draftOf(pricing: Pricing, now: number): PriceDraft {
  const later = new Date(startOfDay(now));
  later.setDate(later.getDate() + DEFAULT_DAYS);
  return {
    normal: plainPrice(pricing.normal),
    promo: pricing.active,
    price: pricing.active ? plainPrice(pricing.promo) : '',
    day: pricing.active && pricing.until ? startOfDay(Date.parse(pricing.until)) : later.getTime(),
  };
}

export function checkPrice(
  draft: PriceDraft,
  base: Pricing,
  now: number,
): { change: Extract<PriceChange, { normal: string }> } | { problems: PriceProblem[] } {
  const normal = parsePrice(draft.normal);
  const price = parsePrice(draft.price);
  const problems: PriceProblem[] = [];
  if (!normal) problems.push('normal');
  if (!draft.promo) return normal ? { change: { normal } } : { problems };
  // Le même jour garde l'heure déjà choisie ; un autre jour va jusqu'au soir.
  const known = base.until ? Date.parse(base.until) : NaN;
  const end = startOfDay(known) === draft.day && known > now ? known : endOfDay(draft.day);
  if (!price) problems.push('price');
  else if (normal && Number(price) >= Number(normal)) problems.push('lower');
  if (end <= now) problems.push('day');
  if (problems.length || !normal || !price) return { problems };
  return { change: { normal, promotion: { price, until: new Date(end).toISOString() } } };
}

/** Le tarif relu correspond-il à ce changement ? */
export function applied(change: PriceChange, pricing: Pricing): boolean {
  if ('chat' in change) return pricing.chat === change.chat;
  if (pricing.normal !== change.normal) return false;
  if (!change.promotion) return !pricing.active;
  return (
    pricing.active &&
    pricing.promo === change.promotion.price &&
    !!pricing.until &&
    Date.parse(pricing.until) === Date.parse(change.promotion.until)
  );
}

export const samePricing = (a: Pricing, b: Pricing): boolean =>
  a.normal === b.normal &&
  a.promo === b.promo &&
  a.until === b.until &&
  a.enabled === b.enabled &&
  a.active === b.active &&
  a.chat === b.chat;
