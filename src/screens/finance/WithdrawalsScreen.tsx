import { View } from 'react-native';
import { Button, DeskPicture, Loading, Notice, PageLinks, ProText } from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { FinancePage } from './FinancePage';
import { financeErrorMessage, type FinanceError } from './financeMessages';
import { amount, dateName } from './financeRules';
import { networkName, statusText } from './withdrawalMessages';
import { maskedNumber, type Withdrawal, type Withdrawals } from './withdrawalRules';

export interface WithdrawalsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  withdrawals?: Withdrawals;
  /** Une demande est restée sans réponse : aide à la retrouver dans la liste. */
  unconfirmed?: boolean;
  refreshing?: boolean;
  error?: FinanceError;
  onOpenPage: (page: number) => void;
  onBack: () => void;
}

/** Suivi des demandes de retrait. */
export function WithdrawalsScreen({
  withdrawals,
  unconfirmed = false,
  refreshing = false,
  error,
  onOpenPage,
  onBack,
}: WithdrawalsScreenProps) {
  const refresh = () => onOpenPage(withdrawals?.page ?? 1);
  const empty = withdrawals && !withdrawals.rows.length && !withdrawals.partial;
  return (
    <FinancePage
      title="Mes retraits"
      summary="Versements vers Mobile Money"
      object="phone"
      heading="Mes revenus"
      refreshing={refreshing && !!withdrawals}
      onRefresh={refresh}
      onBack={onBack}
    >
      {unconfirmed ? (
        <Notice
          title="Votre dernière demande n’a pas été confirmée"
          message="Si elle figure dans cette liste, ne la renvoyez pas. Sinon, actualisez avant d’en faire une autre."
        />
      ) : null}
      {error ? (
        <Notice
          title={withdrawals ? 'Liste non actualisée' : 'Retraits indisponibles'}
          message={financeErrorMessage(error)}
        />
      ) : null}
      {withdrawals?.partial ? (
        <Notice message="Certains retraits n’ont pas pu être lus. Actualisez la liste." />
      ) : null}
      {withdrawals?.rows.map((row) => <WithdrawalCard key={row.id} row={row} />)}
      {empty && !error ? (
        withdrawals.page === 1 && !withdrawals.more ? (
          <View style={{ gap: spacing.md }}>
            <DeskPicture scene="transfer" />
            <ProText variant="heading">Aucun retrait</ProText>
            <ProText variant="reading" color="inkMuted">
              Vos demandes de retrait s’afficheront ici.
            </ProText>
          </View>
        ) : (
          <ProText variant="reading">Rien sur cette page.</ProText>
        )
      ) : null}
      {withdrawals ? (
        <PageLinks
          page={withdrawals.page}
          next={withdrawals.more}
          busy={refreshing}
          onOpenPage={onOpenPage}
        />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos retraits" />
      )}
      {refreshing && !withdrawals ? null : (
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

function WithdrawalCard({ row }: { row: Withdrawal }) {
  const { colors } = useTheme();
  const total = amount(row.amount, row.currency);
  const state = statusText[row.status];
  const waiting = row.status === 'REQUESTED';
  const target = [row.network ? networkName(row.network) : '', maskedNumber(row.number)]
    .filter(Boolean)
    .join(', ');
  const details = [
    `Demandé le ${dateName(row.time)}`,
    target.charAt(0).toUpperCase() + target.slice(1),
    row.reference ? `Référence ${row.reference}` : '',
    state.detail,
  ].filter(Boolean);
  return (
    <View
      accessible
      accessibilityLabel={[total, state.label, ...details].join('. ')}
      style={{
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: spacing.sm,
          rowGap: spacing.xxs,
        }}
      >
        <ProText variant="heading" accessibilityRole="text">
          {total}
        </ProText>
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
            borderRadius: radii.small,
            backgroundColor: waiting ? colors.wait : colors.tint,
          }}
        >
          <ProText variant="captionStrong" color={waiting ? 'onWait' : 'onTint'}>
            {state.label}
          </ProText>
        </View>
      </View>
      <View>
        {details.map((line) => (
          <ProText key={line} color="inkMuted">
            {line}
          </ProText>
        ))}
      </View>
    </View>
  );
}
