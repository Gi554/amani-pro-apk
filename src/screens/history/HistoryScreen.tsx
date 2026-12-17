import { Pressable, View } from 'react-native';
import {
  Button,
  DeskPicture,
  Icon,
  Loading,
  Monogram,
  Notice,
  ObjectPage,
  PageLinks,
  ProText,
  SegmentedControl,
} from '../../components';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { durationText } from '../agenda/agendaRules';
import { clock } from '../day/dayRules';
import { dateName } from '../finance/financeRules';
import {
  emptyText,
  historyErrorMessage,
  historyStatus,
  monthName,
  type HistoryError,
} from './historyMessages';
import {
  byMonth,
  filters,
  lasted,
  pageSpan,
  type HistoryEntry,
  type HistoryFilter,
  type HistoryPage,
} from './historyRules';

export interface HistoryScreenProps {
  /** Filtre affiché, même pendant la lecture. */
  filter: HistoryFilter;
  /** Page lue pour ce filtre. `undefined` tant que rien n'a été lu. */
  history?: HistoryPage;
  refreshing?: boolean;
  error?: HistoryError;
  /** Change de filtre ou de page. */
  onOpen: (filter: HistoryFilter, page: number) => void;
  onOpenEntry: (id: number) => void;
  onBack: () => void;
}

/** Séances terminées, annulées ou manquées. Lecture seule. */
export function HistoryScreen({
  filter,
  history,
  refreshing = false,
  error,
  onOpen,
  onOpenEntry,
  onBack,
}: HistoryScreenProps) {
  // Une page d'un autre filtre ne s'affiche jamais sous celui-ci.
  const page = history?.filter === filter ? history : undefined;
  const refresh = () => onOpen(filter, page?.page ?? 1);
  const { months, undated } = byMonth(page?.entries ?? []);
  const span = pageSpan(page?.entries ?? []);
  const empty = page && !page.entries.length && !page.partial && !error;
  return (
    <ObjectPage
      title="Historique"
      summary="Séances passées, en lecture seule"
      object="binder"
      heading="Agenda"
      refreshing={refreshing && !!page}
      onRefresh={refresh}
      onBack={onBack}
    >
      <SegmentedControl
        options={filters}
        value={filter}
        disabled={refreshing}
        onChange={(next) => onOpen(next, 1)}
      />
      {error ? (
        <Notice
          title={page ? 'Liste non actualisée' : 'Historique indisponible'}
          message={historyErrorMessage(error)}
        />
      ) : null}
      {page?.partial ? (
        <Notice message="Certaines séances n’ont pas pu être lues sur cette page." />
      ) : null}
      {page && span ? (
        <ProText color="inkMuted" accessibilityLiveRegion="polite">
          {span.from === span.to
            ? `Page ${page.page} : séance du ${dateName(span.from)}`
            : `Page ${page.page} : du ${dateName(span.from)} au ${dateName(span.to)}`}
        </ProText>
      ) : null}
      {months.map(({ month, entries }) => (
        <View key={month}>
          <ProText variant="heading">{monthName(month)}</ProText>
          {entries.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              disabled={refreshing}
              onPress={() => onOpenEntry(entry.id)}
            />
          ))}
        </View>
      ))}
      {undated.length ? (
        <View>
          <ProText variant="heading">Date inconnue</ProText>
          {undated.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              disabled={refreshing}
              onPress={() => onOpenEntry(entry.id)}
            />
          ))}
        </View>
      ) : null}
      {empty ? (
        page.page === 1 && !page.more ? (
          <View style={{ gap: spacing.md }}>
            <DeskPicture scene="archive" />
            <ProText variant="reading" color="inkMuted">
              {emptyText[filter]}
            </ProText>
          </View>
        ) : (
          <ProText variant="reading">Rien sur cette page.</ProText>
        )
      ) : null}
      {page ? (
        <>
          <PageLinks
            page={page.page}
            next={page.more}
            busy={refreshing}
            onOpenPage={(next) => onOpen(filter, next)}
          />
          {page.more || page.page > 1 ? (
            <ProText variant="caption" color="inkMuted">
              Les séances sont classées par dernière modification. Une séance ancienne modifiée
              récemment peut apparaître sur une page récente.
            </ProText>
          ) : null}
        </>
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de l’historique" />
      )}
      {refreshing && !page ? null : (
        <Button
          variant="outline"
          label={error ? 'Réessayer' : 'Actualiser'}
          loading={refreshing}
          onPress={refresh}
        />
      )}
    </ObjectPage>
  );
}

interface EntryRowProps {
  entry: HistoryEntry;
  disabled: boolean;
  onPress: () => void;
}

function EntryRow({ entry, disabled, onPress }: EntryRowProps) {
  const { colors } = useTheme();
  const length = lasted(entry);
  const when = entry.start === null ? 'Heure inconnue' : `${dateName(entry.start)}, ${clock(entry.start)}`;
  const detail = [entry.mode, length ? durationText(length.minutes) : ''].filter(Boolean).join(', ');
  const name = entry.label ?? 'Personne suivie';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, when, detail, historyStatus(entry.code)].join('. ')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Monogram pseudonym={entry.label} />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{name}</ProText>
        <ProText variant="caption" color="inkMuted">
          {when}
        </ProText>
        {detail ? (
          <ProText variant="caption" color="inkMuted">
            {detail}
          </ProText>
        ) : null}
      </View>
      <Icon name="chevron" />
    </Pressable>
  );
}
