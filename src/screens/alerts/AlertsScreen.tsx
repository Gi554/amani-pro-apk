import { Pressable, View } from 'react-native';
import {
  Button,
  DeskPicture,
  Icon,
  Loading,
  Monogram,
  Notice,
  PlainPage,
  ProText,
  useBack,
  useNow,
} from '../../components';
import { radii, sizes, spacing, useTheme } from '../../theme';
import { ago, clock } from '../day/dayRules';
import { alertErrorMessage, alertName, pendingCount, type AlertError } from './alertMessages';
import { longestFirst, type AlertDesk, type DistressAlert } from './alertRules';

export interface AlertsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  desk?: AlertDesk;
  /** Instant de la dernière lecture réussie. */
  checkedAt?: number;
  refreshing?: boolean;
  error?: AlertError;
  onRefresh: () => void;
  onOpen: (id: number) => void;
  onBack: () => void;
}

/** Alertes de détresse adressées à ce compte et encore sans réponse. */
export function AlertsScreen({
  desk,
  checkedAt,
  refreshing = false,
  error,
  onRefresh,
  onOpen,
  onBack,
}: AlertsScreenProps) {
  const now = useNow();
  useBack(onBack);
  const items = longestFirst(desk?.items ?? []);
  // Après un échec, une liste vide ne prouve pas que personne n'attend.
  const empty = desk && !items.length && !error;
  return (
    <PlainPage plain onBack={onBack} heading="Alertes">
      <View accessibilityLiveRegion="polite" style={{ gap: spacing.xxs }}>
        <ProText variant="title">
          {items.length || empty ? pendingCount(items.length) : 'Alertes de détresse'}
        </ProText>
        {desk && checkedAt !== undefined ? (
          <ProText color="inkMuted">{`Dernière vérification à ${clock(checkedAt)}`}</ProText>
        ) : null}
      </View>
      {error ? (
        <Notice
          title={
            items.length ? 'Liste non actualisée' : 'Impossible de savoir si une alerte attend'
          }
          message={alertErrorMessage(error)}
        />
      ) : null}
      {items.map((item) => (
        <AlertCard key={item.id} item={item} now={now} onPress={() => onOpen(item.id)} />
      ))}
      {empty ? (
        <>
          <DeskPicture scene="bell" />
          <ProText variant="reading" color="inkMuted">
            Quand une personne demandera de l’aide, son alerte s’affichera ici.
          </ProText>
        </>
      ) : null}
      {!desk && !error ? <Loading label="Lecture des alertes" /> : null}
      {refreshing && !desk && !error ? null : (
        <Button
          variant={error ? 'primary' : 'outline'}
          label={error ? 'Réessayer' : 'Vérifier à nouveau'}
          loading={refreshing}
          onPress={onRefresh}
        />
      )}
    </PlainPage>
  );
}

interface AlertCardProps {
  item: DistressAlert;
  now: number;
  onPress: () => void;
}

function AlertCard({ item, now, onPress }: AlertCardProps) {
  const { colors } = useTheme();
  const name = alertName(item.label);
  const sent = `Envoyée ${ago(item.time, now)}`;
  const relayed = item.escalated ? 'Transmise, toujours sans réponse' : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={['Ouvrir l’alerte', name, sent, relayed].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.button,
        backgroundColor: colors.alert,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Monogram pseudonym={item.label} />
      <View style={{ flex: 1 }}>
        <ProText variant="button" color="onAlert">
          {name}
        </ProText>
        <ProText color="onAlert">{sent}</ProText>
        {relayed ? <ProText color="onAlert">{relayed}</ProText> : null}
      </View>
      <Icon name="chevron" color={colors.onAlert} />
    </Pressable>
  );
}
