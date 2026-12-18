import { RefreshControl, ScrollView, View } from 'react-native';
import {
  Button,
  DeskHeader,
  DeskPicture,
  Loading,
  Notice,
  PageLinks,
  ProText,
  SegmentedControl,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { agendaErrorMessage, doneMessage, type AgendaError } from './agendaMessages';
import {
  canEditSlot,
  type AgendaDone,
  type AgendaKind,
  type AgendaPage,
  type Role,
} from './agendaRules';
import { DayList } from './DayList';

export interface AgendaScreenProps {
  role: Role;
  /** Vue choisie. Une page de l'autre vue n'est pas affichée. */
  kind: AgendaKind;
  agenda?: AgendaPage;
  refreshing?: boolean;
  error?: AgendaError;
  /** Dernière modification confirmée par le serveur. */
  done?: AgendaDone;
  onOpen: (kind: AgendaKind, page: number) => void;
  onAbsence?: () => void;
  onHistory?: () => void;
  onOpenMeeting: (id: number) => void;
  onOpenSlot: (id: number) => void;
  onNewSlot: () => void;
}

const kinds = [
  { value: 'consultations', label: 'Rendez-vous' },
  { value: 'slots', label: 'Créneaux' },
] as const;

/** Onglet Agenda, à placer dans `WorkspaceFrame`. */
export function AgendaScreen({
  role,
  kind,
  agenda: received,
  refreshing = false,
  error,
  done,
  onOpen,
  onAbsence,
  onHistory,
  onOpenMeeting,
  onOpenSlot,
  onNewSlot,
}: AgendaScreenProps) {
  const { colors } = useTheme();
  const now = Date.now();
  const agenda = received?.kind === kind ? received : undefined;
  const slots = kind === 'slots';
  const refresh = () => onOpen(kind, agenda?.page ?? 1);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing && !!agenda} onRefresh={refresh} />}
    >
      <DeskHeader title="Agenda" summary="Heures de votre téléphone" object="calendar" />
      <View
        style={{
          flexGrow: 1,
          gap: spacing.lg,
          marginTop: -radii.page,
          padding: spacing.gutter,
          borderTopLeftRadius: radii.page,
          borderTopRightRadius: radii.page,
          backgroundColor: colors.paper,
        }}
      >
        <SegmentedControl
          options={kinds}
          value={kind}
          disabled={refreshing}
          onChange={(next) => onOpen(next, 1)}
        />
        {!slots && onHistory ? (
          <Button label="Historique des consultations" disabled={refreshing} onPress={onHistory} />
        ) : null}
        {error ? (
          <Notice
            title={agenda ? 'Agenda non actualisé' : 'Agenda indisponible'}
            message={agendaErrorMessage(error)}
          />
        ) : done ? (
          <Notice icon="check" message={doneMessage(done, role)} />
        ) : null}
        {slots && agenda ? (
          <Button label="Ouvrir un créneau" icon="pen" disabled={refreshing} onPress={onNewSlot} />
        ) : null}
        {slots && agenda && onAbsence ? (
          <Button variant="outline" label="Prévoir une absence" disabled={refreshing} onPress={onAbsence} />
        ) : null}
        {agenda?.partial ? (
          <Notice message="Certaines informations manquent dans cette liste. Actualisez-la avant de décider." />
        ) : null}
        {agenda ? (
          <>
            {agenda.entries.length ? (
              <DayList
                entries={agenda.entries}
                now={now}
                onOpen={(entry) => {
                  if (!slots) return () => onOpenMeeting(entry.id);
                  return canEditSlot(entry, now) ? () => onOpenSlot(entry.id) : undefined;
                }}
              />
            ) : agenda.partial ? null : (
              <Empty
                slots={slots}
                alone={agenda.page === 1 && !agenda.next}
                onOpenSlots={() => onOpen('slots', 1)}
              />
            )}
            <PageLinks
              page={agenda.page}
              next={agenda.next}
              busy={refreshing}
              onOpenPage={(page) => onOpen(kind, page)}
            />
          </>
        ) : error ? (
          <DeskPicture scene="unplugged" />
        ) : (
          <Loading label={slots ? 'Lecture de vos créneaux' : 'Lecture de vos rendez-vous'} />
        )}
        {refreshing && !agenda ? null : (
          <Button
            variant="outline"
            label={error ? 'Relire l’agenda' : 'Actualiser'}
            loading={refreshing}
            onPress={refresh}
          />
        )}
      </View>
    </ScrollView>
  );
}

interface EmptyProps {
  slots: boolean;
  /** Seule page de la liste : elle est vraiment vide. */
  alone: boolean;
  onOpenSlots: () => void;
}

function Empty({ slots, alone, onOpenSlots }: EmptyProps) {
  if (!alone) return <ProText variant="reading">Rien sur cette page.</ProText>;
  return (
    <View style={{ gap: spacing.md }}>
      <DeskPicture scene={slots ? 'hours' : 'calendar'} />
      <ProText variant="heading">{slots ? 'Aucun créneau' : 'Aucun rendez-vous'}</ProText>
      <ProText variant="reading" color="inkMuted">
        {slots
          ? 'Ouvrez un créneau pour que l’on puisse réserver un moment avec vous.'
          : 'Les rendez-vous pris avec vous s’afficheront ici.'}
      </ProText>
      {slots ? null : <Button label="Voir mes créneaux" icon="calendar" onPress={onOpenSlots} />}
    </View>
  );
}
