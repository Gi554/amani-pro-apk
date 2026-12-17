/**
 * Indicateurs calculés par le serveur, mois par mois. Rien n'est additionné ici à partir
 * d'une page de liste : une valeur absente reste absente, elle ne devient jamais zéro.
 */
export interface MonthActivity {
  /** AAAA-MM */
  month: string;
  currency: string;
  /** Montants en texte, comme le serveur les donne. `null` : non lu. */
  gross: string | null;
  commission: string | null;
  net: string | null;
  /** Séances payées dans le mois. `null` : non lu. */
  paidSessions: number | null;
  /** Paiements remboursés dans le mois. */
  refunds: number | null;
}

/** Douze mois d'une année, du serveur. Une liste vide veut dire : non lue. */
export interface YearActivity {
  year: number;
  /** Mois de 1 à 12, montants nets en texte. */
  months: readonly { month: number; net: string }[];
}

/** « 2026-12 » et un décalage donnent le mois voisin. */
export function shiftMonth(month: string, by: number): string {
  const [year = 0, number = 1] = month.split('-').map(Number);
  const date = new Date(year, number - 1 + by, 1);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`;
}

export const monthOf = (time: number): string =>
  shiftMonth(
    `${new Date(time).getFullYear()}-${`${new Date(time).getMonth() + 1}`.padStart(2, '0')}`,
    0,
  );

/** On ne demande pas l'avenir. */
export const isFuture = (month: string, now: number): boolean => month > monthOf(now);

export interface Bar {
  month: number;
  value: number;
  /** Part de la plus haute barre, de 0 à 1. */
  share: number;
}

/** Barres de l'année. Une année toute à zéro donne des barres vides, pas une erreur. */
export function bars(year: YearActivity): Bar[] {
  const values = Array.from({ length: 12 }, (_, index) => {
    const found = year.months.find(({ month }) => month === index + 1);
    const value = found ? Number(found.net) : 0;
    return Number.isFinite(value) && value > 0 ? value : 0;
  });
  const top = Math.max(...values);
  return values.map((value, index) => ({
    month: index + 1,
    value,
    share: top > 0 ? value / top : 0,
  }));
}

export const sessionsText = (count: number | null): string =>
  count === null
    ? 'Non disponible'
    : count === 0
      ? 'Aucune'
      : count === 1
        ? '1 séance'
        : `${count} séances`;
