import { View } from 'react-native';
import {
  Button,
  DeskPicture,
  Loading,
  Monogram,
  Notice,
  PlainPage,
  ProText,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { durationText } from '../agenda/agendaRules';
import { clock } from '../day/dayRules';
import { dateName } from '../finance/financeRules';
import {
  cancelledText,
  historyErrorMessage,
  historyStatus,
  type HistoryError,
} from './historyMessages';
import { lasted, type HistoryEntry } from './historyRules';

export interface HistoryEntryScreenProps {
  /** Séance relue. `undefined` pendant la lecture. */
  entry?: HistoryEntry;
  refreshing?: boolean;
  error?: HistoryError;
  onReload: () => void;
  /** Dossier partagé de la personne. Absent si le lien n'existe plus. */
  onOpenPerson?: () => void;
  onBack: () => void;
}

/** Une séance passée. Rien ne s'y modifie. */
export function HistoryEntryScreen({
  entry,
  refreshing = false,
  error,
  onReload,
  onOpenPerson,
  onBack,
}: HistoryEntryScreenProps) {
  const { colors } = useTheme();
  useBack(onBack);
  const length = entry && lasted(entry);
  const facts = entry
    ? [
        {
          label: 'Date',
          value: entry.start === null ? 'Inconnue' : `${dateName(entry.start)}, ${clock(entry.start)}`,
        },
        { label: 'Mode', value: entry.mode },
        {
          label: length?.measured ? 'Durée de l’appel' : 'Durée prévue',
          value: length ? durationText(length.minutes) : '',
        },
        { label: 'Statut', value: cancelledText(entry.cancelledBy) ?? historyStatus(entry.code) },
      ].filter(({ value }) => value)
    : [];
  return (
    <PlainPage onBack={onBack} heading="Historique">
      {entry ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Monogram pseudonym={entry.label} />
            <ProText variant="title" style={{ flex: 1 }}>
              {entry.label ?? 'Personne suivie'}
            </ProText>
          </View>
          {error ? (
            <Notice title="Séance non actualisée" message={historyErrorMessage(error)} />
          ) : null}
          <View
            style={{
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radii.page,
              backgroundColor: colors.surface,
            }}
          >
            {facts.map(({ label, value }) => (
              <View key={label} accessible>
                <ProText variant="caption" color="inkMuted">
                  {label}
                </ProText>
                <ProText variant="bodyStrong">{value}</ProText>
              </View>
            ))}
          </View>
          <ProText color="inkMuted">
            Cette séance est passée : elle ne se modifie plus. Les notes et les motifs écrits ne
            sont pas affichés ici.
          </ProText>
          {onOpenPerson ? (
            <Button
              variant="outline"
              icon="person"
              label="Voir le dossier partagé"
              disabled={refreshing}
              onPress={onOpenPerson}
            />
          ) : null}
        </>
      ) : error ? (
        <>
          <Notice title="Séance indisponible" message={historyErrorMessage(error)} />
          <DeskPicture scene="unplugged" />
          <Button label="Réessayer" loading={refreshing} onPress={onReload} />
        </>
      ) : (
        <Loading label="Lecture de la séance" />
      )}
    </PlainPage>
  );
}
