import { useWindowDimensions, View } from 'react-native';
import {
  Button,
  DeskPicture,
  IconButton,
  Loading,
  Notice,
  ObjectPage,
  ProText,
  useNow,
} from '../../components';
import { borders, radii, spacing, useTheme } from '../../theme';
import { financeErrorMessage, type FinanceError } from '../finance/financeMessages';
import { amount, monthName } from '../finance/financeRules';
import { Money } from '../finance/Money';
import {
  bars,
  isFuture,
  sessionsText,
  shiftMonth,
  type MonthActivity,
  type YearActivity,
} from './activityRules';

export interface ActivityScreenProps {
  /** Mois affiché, AAAA-MM. */
  month: string;
  /** Indicateurs de ce mois. `undefined` tant que rien n'a été lu. */
  activity?: MonthActivity;
  /** Année du mois affiché. Absente : la courbe ne s'affiche pas. */
  year?: YearActivity;
  refreshing?: boolean;
  error?: FinanceError;
  onOpenMonth: (month: string) => void;
  onBack: () => void;
}

const SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Synthèse de l'activité, par mois. Aucune personne n'y apparaît. */
export function ActivityScreen({
  month,
  activity,
  year,
  refreshing = false,
  error,
  onOpenMonth,
  onBack,
}: ActivityScreenProps) {
  const now = useNow();
  // Les chiffres d'un autre mois ne s'affichent jamais sous celui-ci.
  const shown = activity?.month === month ? activity : undefined;
  const thisYear = Number(month.slice(0, 4));
  const series = year?.year === thisYear ? year : undefined;
  const next = shiftMonth(month, 1);
  const name = monthName(month);
  return (
    <ObjectPage
      title="Mon activité"
      summary="Chiffres calculés par Amani"
      object="chart"
      refreshing={refreshing && !!shown}
      onRefresh={() => onOpenMonth(month)}
      onBack={onBack}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <IconButton
          icon="back"
          label="Mois précédent"
          disabled={refreshing}
          onPress={() => onOpenMonth(shiftMonth(month, -1))}
        />
        <ProText
          variant="heading"
          align="center"
          accessibilityLiveRegion="polite"
          style={{ flex: 1 }}
        >
          {name}
        </ProText>
        <IconButton
          icon="chevron"
          label="Mois suivant"
          disabled={refreshing || isFuture(next, now)}
          onPress={() => onOpenMonth(next)}
        />
      </View>
      {error ? (
        <Notice
          title={shown ? 'Chiffres non actualisés' : 'Chiffres indisponibles'}
          message={financeErrorMessage(error)}
        />
      ) : null}
      {shown ? (
        <Month activity={shown} />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label={`Lecture de ${name}`} />
      )}
      {series?.months.length ? (
        <YearBars year={series} month={month} currency={shown?.currency} />
      ) : series ? (
        <Notice message={`La courbe de ${series.year} n’a pas pu être lue.`} />
      ) : null}
      <ProText variant="caption" color="inkMuted">
        Les revenus comptent les paiements réussis, à la date du paiement. Le nombre de séances
        tenues n’est pas encore fourni par le serveur.
      </ProText>
      {refreshing && !shown ? null : (
        <Button
          variant="outline"
          label={error ? 'Réessayer' : 'Actualiser'}
          loading={refreshing}
          onPress={() => onOpenMonth(month)}
        />
      )}
    </ObjectPage>
  );
}

function Month({ activity }: { activity: MonthActivity }) {
  const { colors } = useTheme();
  const { currency } = activity;
  const money = (value: string | null) =>
    value === null ? 'Non disponible' : amount(value, currency);
  return (
    <View style={{ gap: spacing.md }}>
      {activity.net === null ? (
        <Figure label="Net pour vous" value="Non disponible" strong />
      ) : (
        <View
          accessible
          accessibilityLabel={`Net pour vous, ${money(activity.net)}`}
          style={{
            gap: spacing.xxs,
            padding: spacing.md,
            borderRadius: radii.page,
            backgroundColor: colors.tint,
          }}
        >
          <ProText variant="caption" color="onTint">
            Net pour vous
          </ProText>
          <Money value={activity.net} currency={currency} color="onTint" />
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <Figure label="Séances payées" value={sessionsText(activity.paidSessions)} />
        <Figure label="Payé par les personnes" value={money(activity.gross)} />
        <Figure label="Commission Amani" value={money(activity.commission)} />
        <Figure
          label="Remboursements"
          value={
            activity.refunds === null
              ? 'Non disponible'
              : activity.refunds === 0
                ? 'Aucun'
                : `${activity.refunds}`
          }
        />
      </View>
    </View>
  );
}

interface FigureProps {
  label: string;
  value: string;
  strong?: boolean;
}

/** Une valeur, ou « Non disponible » : jamais un zéro inventé. */
function Figure({ label, value, strong = false }: FigureProps) {
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // La grande carte est seule sur sa ligne. Les petites passent une par ligne avec un grand texte.
  const wide = strong;
  const narrow = width / Math.max(1, fontScale) < 300;
  const missing = value === 'Non disponible';
  return (
    <View
      accessible
      style={{
        ...(wide ? null : { flexGrow: 1, flexBasis: narrow ? '100%' : '40%' }),
        gap: spacing.xxs,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: strong ? colors.tint : colors.surface,
      }}
    >
      <ProText variant="caption" color={strong ? 'onTint' : 'inkMuted'}>
        {label}
      </ProText>
      <ProText
        variant={strong ? 'title' : 'heading'}
        accessibilityRole="text"
        color={strong ? 'onTint' : missing ? 'inkMuted' : 'ink'}
      >
        {value}
      </ProText>
    </View>
  );
}

interface YearBarsProps {
  year: YearActivity;
  month: string;
  currency?: string;
}

/** Net de chaque mois. Le mois ouvert est marqué par sa lettre, pas seulement par la couleur. */
function YearBars({ year, month, currency = 'XOF' }: YearBarsProps) {
  const { colors } = useTheme();
  const selected = Number(month.slice(5, 7));
  const list = bars(year);
  const best = list.reduce((top, bar) => (bar.value > top.value ? bar : top), list[0]!);
  return (
    <View style={{ gap: spacing.sm }}>
      <ProText variant="heading">{`Net en ${year.year}`}</ProText>
      <View
        accessible
        accessibilityLabel={list
          .map(
            ({ month: index, value }) =>
              `${monthName(`${year.year}-${`${index}`.padStart(2, '0')}`)} : ${amount(`${value}`, currency)}`,
          )
          .join('. ')}
        style={{
          height: 140,
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: spacing.xxs,
          paddingBottom: spacing.xxs,
          borderBottomWidth: borders.line,
          borderBottomColor: colors.line,
        }}
      >
        {list.map(({ month: index, share }) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: `${Math.max(share * 100, 2)}%`,
              borderTopLeftRadius: radii.small,
              borderTopRightRadius: radii.small,
              backgroundColor: index === selected ? colors.action : colors.tint,
            }}
          />
        ))}
      </View>
      <View
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', gap: spacing.xxs }}
      >
        {SHORT.map((letter, index) => (
          <ProText
            key={index}
            variant={index + 1 === selected ? 'captionStrong' : 'caption'}
            color={index + 1 === selected ? 'ink' : 'inkMuted'}
            align="center"
            maxFontSizeMultiplier={1.2}
            style={{ flex: 1 }}
          >
            {letter}
          </ProText>
        ))}
      </View>
      {best.value > 0 ? (
        <ProText color="inkMuted">
          {`Meilleur mois : ${monthName(`${year.year}-${`${best.month}`.padStart(2, '0')}`)}, ${amount(`${best.value}`, currency)}.`}
        </ProText>
      ) : (
        <ProText color="inkMuted">Aucun revenu net cette année.</ProText>
      )}
    </View>
  );
}
