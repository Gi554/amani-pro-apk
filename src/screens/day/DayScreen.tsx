import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import {
  AlertBand,
  Button,
  Counter,
  DeskScene,
  Icon,
  Monogram,
  Notice,
  ProText,
} from '../../components';
import { radii, sizes, spacing, TableSurface, useTheme } from '../../theme';
import { DayHeader } from './DayHeader';
import {
  ago,
  clock,
  dayErrorMessage,
  daySummary,
  delay,
  describeEntry,
  greeting,
  isOngoing,
  nextEntry,
  onThread,
  wording,
  type Day,
  type DayEntry,
  type DayError,
} from './dayRules';
import { DayThread, modeIcon } from './DayThread';

const TICK = 15_000;

export interface DayScreenProps {
  role: 'PROFESSIONAL' | 'VOLUNTEER';
  /** Prénom, s'il est connu. */
  name?: string;
  /** `undefined` tant que rien n'a été lu. */
  day?: Day;
  refreshing?: boolean;
  error?: DayError;
  /** Alerte de détresse adressée à ce compte. Pseudonyme seulement. */
  alert?: { label: string; at: number };
  /** Aussi appelé une fois au passage à minuit. */
  onRefresh: () => void;
  onOpenEntry: (id: number) => void;
  onOpenRequests: () => void;
  /** Proposé quand il n'y a plus rien au programme. */
  onOpenSlots?: () => void;
  onOpenAlert?: () => void;
  /** Affiche la cloche. Absent : pas de cloche. */
  onOpenAlerts?: () => void;
}

/** Accueil d'un compte ouvert, à placer dans `WorkspaceFrame`. */
export function DayScreen({
  role,
  name,
  day: received,
  refreshing = false,
  error,
  alert,
  onRefresh,
  onOpenEntry,
  onOpenRequests,
  onOpenSlots,
  onOpenAlert,
  onOpenAlerts,
}: DayScreenProps) {
  const { colors } = useTheme();
  const now = useNow();
  const expired = received !== undefined && now >= received.until;
  // Après minuit, la liste d'hier ne doit plus passer pour celle du jour.
  const day = expired ? undefined : received;
  const renewed = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!expired || refreshing || renewed.current === received.until) return;
    renewed.current = received.until;
    onRefresh();
  }, [expired, refreshing, received, onRefresh]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={
        <RefreshControl refreshing={refreshing && !!day} onRefresh={onRefresh} />
      }
    >
      <DayHeader
        title={greeting(now, name)}
        summary={day ? daySummary(day, role, now) : undefined}
        onOpenAlerts={onOpenAlerts}
      />
      {alert && onOpenAlert ? (
        <View style={{ marginTop: -radii.page }}>
          <AlertBand
            title="Alerte de détresse"
            detail={`${alert.label}, ${ago(alert.at, now)}`}
            actionLabel="Ouvrir l’alerte"
            onPress={onOpenAlert}
          />
        </View>
      ) : null}
      <View
        style={{
          flexGrow: 1,
          gap: spacing.lg,
          marginTop: alert && onOpenAlert ? 0 : -radii.page,
          paddingVertical: spacing.lg,
          borderTopLeftRadius: alert && onOpenAlert ? 0 : radii.page,
          borderTopRightRadius: alert && onOpenAlert ? 0 : radii.page,
          backgroundColor: colors.paper,
        }}
      >
        {error ? (
          <Gutter>
            {day ? null : <Picture />}
            <Notice
              title={day ? 'Journée non actualisée' : 'Journée indisponible'}
              message={dayErrorMessage(error)}
            />
          </Gutter>
        ) : null}
        {day ? (
          <Loaded
            {...{ role, day, now, onOpenEntry, onOpenRequests, onOpenSlots }}
          />
        ) : error ? null : (
          <Gutter>
            <Loading />
          </Gutter>
        )}
        {/* Pendant la première lecture, l'attente est déjà annoncée au-dessus. */}
        {refreshing && !day && !error ? null : (
          <Gutter>
            <Button
              variant="outline"
              label={error ? 'Réessayer' : 'Actualiser la journée'}
              loading={refreshing}
              onPress={onRefresh}
            />
          </Gutter>
        )}
      </View>
    </ScrollView>
  );
}

type LoadedProps = Pick<DayScreenProps, 'role' | 'onOpenEntry' | 'onOpenRequests' | 'onOpenSlots'> & {
  day: Day;
  now: number;
};

function Loaded({ role, day, now, onOpenEntry, onOpenRequests, onOpenSlots }: LoadedProps) {
  const { entries, partial, pending, more } = day;
  if (!entries && pending === null) {
    return (
      <Gutter>
        <Picture />
        <Notice
          title="Journée indisponible"
          message="L’agenda et les demandes n’ont pas pu être lus. Vérifiez votre réseau, puis actualisez."
        />
      </Gutter>
    );
  }
  const next = entries ? nextEntry(entries, now) : undefined;
  const thread = entries ? onThread(entries) : [];
  return (
    <>
      {next ? (
        <Gutter>
          <NextEntry entry={next} role={role} now={now} onOpen={() => onOpenEntry(next.id)} />
        </Gutter>
      ) : null}
      {pending ? <Requests count={pending} more={more} onPress={onOpenRequests} /> : null}
      {pending === null ? (
        <Gutter>
          <Notice message="Les demandes n’ont pas pu être lues. Actualisez la journée." />
        </Gutter>
      ) : null}
      <Gutter>
        <ProText variant="heading">Le fil de la journée</ProText>
        {!entries ? (
          <Notice message="L’agenda n’a pas pu être lu. Actualisez la journée." />
        ) : partial ? (
          <Notice message="Certains rendez-vous manquent dans cette liste. Vérifiez votre agenda." />
        ) : null}
        {thread.length ? (
          <DayThread
            entries={thread}
            currentId={next?.id}
            now={now}
            onOpenEntry={onOpenEntry}
          />
        ) : entries && !partial ? (
          <>
            <Picture />
            <ProText variant="reading" color="inkMuted">
              Vos prochains rendez-vous du jour s’afficheront ici.
            </ProText>
            {onOpenSlots ? (
              <Button label="Ouvrir des créneaux" icon="calendar" onPress={onOpenSlots} />
            ) : null}
          </>
        ) : null}
      </Gutter>
    </>
  );
}

interface NextEntryProps {
  entry: DayEntry & { start: number };
  role: DayScreenProps['role'];
  now: number;
  onOpen: () => void;
}

function NextEntry({ entry, role, now, onOpen }: NextEntryProps) {
  const { colors } = useTheme();
  const words = wording[role];
  const when = isOngoing(entry) ? words.ongoing : `${words.next}, ${delay(entry.start, now)}`;
  const description = describeEntry(entry);
  const icon = modeIcon(entry.mode);
  return (
    <>
      <View
        accessible
        accessibilityLabel={[when, clock(entry.start), entry.label, description]
          .filter(Boolean)
          .join('. ')}
        style={{ gap: spacing.xs }}
      >
        <View>
          <ProText color="inkMuted">{when}</ProText>
          <ProText variant="figure">{clock(entry.start)}</ProText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          {entry.label ? <Monogram pseudonym={entry.label} /> : null}
          <View style={{ flex: 1 }}>
            {entry.label ? <ProText variant="bodyStrong">{entry.label}</ProText> : null}
            <ProText color={entry.label ? 'inkMuted' : 'ink'}>{description}</ProText>
          </View>
          {icon ? <Icon name={icon} size={30} color={colors.action} /> : null}
        </View>
      </View>
      <Button label={words.open} onPress={onOpen} />
    </>
  );
}

function Requests({ count, more, onPress }: { count: number; more: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const label = count > 1 || more ? 'demandes à lire' : 'demande à lire';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${more ? 'Plus de ' : ''}${count} ${label}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.gutter,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Counter value={count} more={more} />
      <ProText variant="bodyStrong" style={{ flex: 1 }}>
        {label}
      </ProText>
      <Icon name="chevron" />
    </Pressable>
  );
}

/** Un coin de table, pour les pages qui n'ont rien à lister. */
function Picture() {
  return (
    <TableSurface>
      <Table />
    </TableSurface>
  );
}

function Table() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 190,
        overflow: 'hidden',
        borderRadius: radii.page,
        backgroundColor: colors.paper,
      }}
    >
      <DeskScene name="calm" />
    </View>
  );
}

function Loading() {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Lecture de votre journée"
      accessibilityState={{ busy: true }}
      style={{ minHeight: sizes.button, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <ActivityIndicator color={colors.action} />
      <ProText variant="reading" style={{ flex: 1 }}>
        Lecture de votre journée
      </ProText>
    </View>
  );
}

function Gutter({ children }: { children: ReactNode }) {
  return <View style={{ gap: spacing.md, paddingHorizontal: spacing.gutter }}>{children}</View>;
}

/** L'heure du téléphone, relue régulièrement pour les délais et le passage à minuit. */
function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK);
    return () => clearInterval(timer);
  }, []);
  return now;
}
