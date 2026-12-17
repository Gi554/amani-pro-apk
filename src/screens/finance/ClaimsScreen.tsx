import { View } from 'react-native';
import { Button, DeskPicture, Loading, Notice, PageLinks, ProText } from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { FinancePage } from './FinancePage';
import { financeErrorMessage, type FinanceError } from './financeMessages';
import { claimAmount, dateName, isOpenClaim, type Claim, type Claims } from './financeRules';

export interface ClaimsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  claims?: Claims;
  refreshing?: boolean;
  error?: FinanceError;
  onOpenPage: (page: number) => void;
  onBack: () => void;
}

/** Suivi des réclamations sur un paiement ou un versement. */
export function ClaimsScreen({
  claims,
  refreshing = false,
  error,
  onOpenPage,
  onBack,
}: ClaimsScreenProps) {
  const refresh = () => onOpenPage(claims?.page ?? 1);
  return (
    <FinancePage
      title="Mes réclamations"
      summary="Suivies par l’équipe Amani"
      object="receipt"
      refreshing={refreshing && !!claims}
      onRefresh={refresh}
      onBack={onBack}
    >
      {error ? (
        <Notice
          title={claims ? 'Liste non actualisée' : 'Réclamations indisponibles'}
          message={financeErrorMessage(error)}
        />
      ) : null}
      {claims?.partial ? (
        <Notice message="Certaines réclamations ou certains montants n’ont pas pu être lus." />
      ) : null}
      {claims?.rows.map((claim) => <ClaimCard key={claim.id} claim={claim} />)}
      {claims && !claims.rows.length && !claims.partial ? (
        claims.page === 1 && !claims.more ? (
          <View style={{ gap: spacing.md }}>
            <DeskPicture scene="receipt" />
            <ProText variant="heading">Aucune réclamation</ProText>
            <ProText variant="reading" color="inkMuted">
              Vos réclamations sur un paiement ou un versement s’afficheront ici.
            </ProText>
          </View>
        ) : (
          <ProText variant="reading">Rien sur cette page.</ProText>
        )
      ) : null}
      {claims ? (
        <PageLinks page={claims.page} next={claims.more} busy={refreshing} onOpenPage={onOpenPage} />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos réclamations" />
      )}
      {refreshing && !claims ? null : (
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

function ClaimCard({ claim }: { claim: Claim }) {
  const { colors } = useTheme();
  const open = isOpenClaim(claim.status);
  const details = [
    `Envoyée le ${dateName(claim.time)}`,
    claim.reference ? `Référence ${claim.reference}` : '',
    claim.claimed ? `Montant réclamé : ${claimAmount(claim.claimed)}` : '',
    claim.recovered ? `Montant récupéré : ${claimAmount(claim.recovered)}` : '',
  ].filter(Boolean);
  return (
    <View
      accessible
      accessibilityLabel={[claim.reason, claim.status, ...details].join('. ')}
      style={{
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <View
        style={{
          alignSelf: 'flex-start',
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xxs,
          borderRadius: radii.small,
          backgroundColor: open ? colors.wait : colors.tint,
        }}
      >
        <ProText variant="captionStrong" color={open ? 'onWait' : 'onTint'}>
          {claim.status}
        </ProText>
      </View>
      <ProText variant="heading" accessibilityRole="text">
        {claim.reason}
      </ProText>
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
