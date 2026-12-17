import { useWindowDimensions, View } from 'react-native';
import {
  Button,
  DeskPicture,
  Loading,
  MenuRow,
  Notice,
  PageLinks,
  ProText,
  TextLink,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme, type ThemeColors } from '../../theme';
import { FinancePage } from './FinancePage';
import { financeErrorMessage, partText, type FinanceError } from './financeMessages';
import {
  amount,
  dateName,
  monthName,
  shares,
  type Earnings,
  type MonthSummary,
  type Operation,
  type Wallet,
  type WalletPart,
} from './financeRules';
import { Money } from './Money';
import { wholeAmount } from './withdrawalRules';

export interface EarningsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  earnings?: Earnings;
  refreshing?: boolean;
  error?: FinanceError;
  onOpenPage: (page: number) => void;
  /** Signaler un problème sur ce paiement. Absent : rien n'est proposé. */
  onClaim?: (operation: Operation) => void;
  onOpenClaims: () => void;
  /** Ouvre la demande de retrait. Absent : aucun retrait n'est proposé. */
  onWithdraw?: () => void;
  onOpenWithdrawals?: () => void;
  onBack: () => void;
}

/** Solde, honoraires du mois et opérations. */
export function EarningsScreen({
  earnings,
  refreshing = false,
  error,
  onOpenPage,
  onOpenClaims,
  onClaim,
  onWithdraw,
  onOpenWithdrawals,
  onBack,
}: EarningsScreenProps) {
  const refresh = () => onOpenPage(earnings?.page ?? 1);
  const first = earnings?.page === 1;
  return (
    <FinancePage
      title="Mes revenus"
      summary="Solde, honoraires et paiements"
      object="coins"
      refreshing={refreshing && !!earnings}
      onRefresh={refresh}
      onBack={onBack}
    >
      {error ? (
        <Notice
          title={earnings ? 'Montants non actualisés' : 'Revenus indisponibles'}
          message={financeErrorMessage(error)}
        />
      ) : null}
      {first ? (
        <>
          {earnings.wallet ? (
            <>
              <Balance wallet={earnings.wallet} />
              {onWithdraw ? (
                <Button
                  label="Demander un retrait"
                  disabled={refreshing || !!error || wholeAmount(earnings.wallet.available) === 0}
                  onPress={onWithdraw}
                />
              ) : null}
            </>
          ) : (
            <Notice title="Solde non lu" message="Cela ne veut pas dire qu’il est à zéro. Actualisez la page." />
          )}
          {earnings.summary ? (
            <Month summary={earnings.summary} />
          ) : (
            <Notice message="Les honoraires du mois n’ont pas pu être lus." />
          )}
        </>
      ) : null}
      {earnings ? (
        <Operations onClaim={onClaim} earnings={earnings} busy={refreshing} onOpenPage={onOpenPage} />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos revenus" />
      )}
      <View>
        {onOpenWithdrawals ? (
          <MenuRow
            icon="send"
            label="Mes retraits"
            detail="Demandes et versements"
            onPress={onOpenWithdrawals}
          />
        ) : null}
        <MenuRow
          icon="talk"
          label="Mes réclamations"
          detail="Un montant ou un versement à vérifier"
          onPress={onOpenClaims}
        />
      </View>
      {refreshing && !earnings ? null : (
        <Button
          variant="outline"
          label={error ? 'Réessayer' : 'Actualiser'}
          loading={refreshing}
          onPress={refresh}
        />
      )}
    </FinancePage>
  );
}

const partColor: Record<WalletPart, keyof ThemeColors> = {
  available: 'action',
  pending: 'wait',
  requested: 'control',
  withdrawn: 'tint',
};

function Balance({ wallet }: { wallet: Wallet }) {
  const { colors } = useTheme();
  const available = amount(wallet.available, wallet.currency);
  const parts = shares(wallet);
  return (
    <View style={{ gap: spacing.md }}>
      <View accessible accessibilityLabel={`Disponible, ${available}`}>
        <ProText color="inkMuted">{partText.available.label}</ProText>
        <Money hero value={wallet.available} currency={wallet.currency} />
      </View>
      {parts.length > 1 ? (
        <View
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: spacing.xxs, height: spacing.sm }}
        >
          {parts.map(({ part, weight }) => (
            <View
              key={part}
              style={{
                flex: weight,
                // Une petite part reste visible.
                minWidth: spacing.xs,
                borderRadius: radii.small,
                backgroundColor: colors[partColor[part]],
              }}
            />
          ))}
        </View>
      ) : null}
      <View style={{ gap: spacing.sm }}>
        {(['pending', 'requested', 'withdrawn'] as const).map((part) => (
          <Line
            key={part}
            dot={partColor[part]}
            label={partText[part].label}
            detail={partText[part].detail}
            value={amount(wallet[part], wallet.currency)}
          />
        ))}
      </View>
    </View>
  );
}

function Month({ summary }: { summary: MonthSummary }) {
  const { colors } = useTheme();
  const money = (value: string) => amount(value, summary.currency);
  return (
    <View
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <ProText variant="heading">{`Honoraires de ${monthName(summary.month)}`}</ProText>
      <Line label="Payé par les personnes" value={money(summary.gross)} />
      <Line label="Commission Amani" value={money(summary.commission)} />
      <View style={{ height: borders.line, backgroundColor: colors.line }} />
      <Line strong label="Net pour vous" value={money(summary.net)} />
    </View>
  );
}

interface LineProps {
  label: string;
  value: string;
  detail?: string;
  dot?: keyof ThemeColors;
  strong?: boolean;
}

/** Libellé à gauche, montant à droite. Le montant passe dessous quand la place manque. */
function Line({ label, value, detail, dot, strong = false }: LineProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={[`${label}, ${value}`, detail].filter(Boolean).join('. ')}
      style={{ flexDirection: 'row', gap: spacing.sm }}
    >
      {dot ? (
        <View
          style={{
            width: spacing.sm,
            height: spacing.sm,
            marginTop: 6,
            borderRadius: spacing.xxs,
            backgroundColor: colors[dot],
          }}
        />
      ) : null}
      <View style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            columnGap: spacing.sm,
          }}
        >
          <ProText variant={strong ? 'bodyStrong' : 'body'} style={{ flexShrink: 1 }}>
            {label}
          </ProText>
          <ProText variant="bodyStrong">{value}</ProText>
        </View>
        {detail ? (
          <ProText variant="caption" color="inkMuted">
            {detail}
          </ProText>
        ) : null}
      </View>
    </View>
  );
}

interface OperationsProps {
  earnings: Earnings;
  busy: boolean;
  onOpenPage: (page: number) => void;
  onClaim?: (operation: Operation) => void;
}

function Operations({ earnings, busy, onOpenPage, onClaim }: OperationsProps) {
  const { colors } = useTheme();
  const { rows, page, more, partial } = earnings;
  return (
    <View style={{ gap: spacing.md }}>
      <ProText variant="heading">Opérations</ProText>
      {rows === null ? (
        <Notice message="Les opérations n’ont pas pu être lues. Actualisez la page." />
      ) : partial ? (
        <Notice message="Certaines opérations manquent dans cette liste." />
      ) : null}
      {rows?.length ? (
        <View>
          {rows.map((row) => (
            <View
              key={row.id}
              style={{ borderBottomWidth: borders.line, borderBottomColor: colors.line }}
            >
              <OperationRow row={row} />
              {onClaim ? (
                <View style={{ marginTop: -spacing.xs }}>
                  <TextLink
                    label="Signaler un problème"
                    disabled={busy}
                    onPress={() => onClaim(row)}
                  />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : rows && !partial ? (
        page === 1 && !more ? (
          <>
            <DeskPicture scene="coins" />
            <ProText variant="reading" color="inkMuted">
              Les paiements de vos séances et de vos messages s’afficheront ici.
            </ProText>
          </>
        ) : (
          <ProText variant="reading">Rien sur cette page.</ProText>
        )
      ) : null}
      <PageLinks page={page} next={more} busy={busy} onOpenPage={onOpenPage} />
    </View>
  );
}

function OperationRow({ row }: { row: Operation }) {
  const stacked = useWindowDimensions().fontScale > 1.3;
  const date = dateName(row.time);
  const gross = amount(row.gross, row.currency);
  const net = row.net === null ? undefined : amount(row.net, row.currency);
  return (
    <View
      accessible
      accessibilityLabel={[
        row.purpose,
        date,
        row.status,
        net ? `Net ${net}, sur ${gross}` : `Montant ${gross}`,
      ].join('. ')}
      style={{
        minHeight: sizes.row,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: spacing.md,
        paddingVertical: spacing.sm,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <ProText variant="bodyStrong">{row.purpose}</ProText>
        <ProText variant="caption" color="inkMuted">
          {date}
        </ProText>
        {net ? null : <ProText variant="captionStrong">{row.status}</ProText>}
      </View>
      <View style={{ alignItems: stacked ? 'flex-start' : 'flex-end' }}>
        {/* Sans net, l'argent n'est pas acquis : le montant reste en retrait. */}
        <ProText variant={net ? 'bodyStrong' : 'body'} color={net ? 'ink' : 'inkMuted'}>
          {net ?? gross}
        </ProText>
        {net ? (
          <ProText variant="caption" color="inkMuted">
            {`net sur ${gross}`}
          </ProText>
        ) : null}
      </View>
    </View>
  );
}
