import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskPage,
  Loading,
  Monogram,
  Notice,
  PageLinks,
  PlainPage,
  ProText,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import {
  agendaErrorMessage,
  consequence,
  mustReload,
  stepLabel,
  type AgendaError,
} from './agendaMessages';
import {
  dayName,
  freeSlots,
  fullDate,
  lookOf,
  lower,
  meetingSteps,
  statusLabel,
  timeText,
  type AgendaEntry,
  type AgendaPage,
  type Look,
  type MeetingAction,
  type MeetingChange,
  type Role,
} from './agendaRules';
import { DayList } from './DayList';

export interface MeetingScreenProps {
  role: Role;
  meeting: AgendaEntry;
  /** Page de créneaux lue pour déplacer ce rendez-vous. */
  options?: AgendaPage;
  /** Lecture ou modification en cours. */
  busy?: boolean;
  error?: AgendaError;
  /** Appelé après la confirmation à l'écran : ne pas la redemander. */
  onChange: (change: MeetingChange) => void;
  onLoadSlots: (page: number) => void;
  /** Relit l'agenda après un conflit ou un résultat incertain. */
  onReload: () => void;
  /** Ouvre la salle audio ou vidéo d'une séance en cours. */
  onJoin?: () => void;
  onBack: () => void;
}

type Pending = { step: MeetingAction } | { step: 'move'; slot: AgendaEntry };

export function MeetingScreen({
  role,
  meeting,
  options,
  busy = false,
  error,
  onChange,
  onLoadSlots,
  onReload,
  onJoin,
  onBack,
}: MeetingScreenProps) {
  const now = Date.now();
  const [moving, setMoving] = useState(false);
  const [pending, setPending] = useState<Pending>();

  // Le rendez-vous a changé : une confirmation préparée avant ne vaut plus.
  useEffect(() => {
    setMoving(false);
    setPending(undefined);
  }, [meeting.id, meeting.code, meeting.start]);
  // Une erreur referme la confirmation : rien ne repart sans un nouveau choix.
  useEffect(() => {
    if (error) setPending(undefined);
  }, [error]);

  const back = useCallback(() => {
    if (busy) return;
    if (pending) setPending(undefined);
    else if (moving) setMoving(false);
    else onBack();
  }, [busy, pending, moving, onBack]);
  useBack(back);

  const stale = mustReload(error);
  const { lead, steps } = meetingSteps(meeting, now);
  const canJoin =
    !!onJoin && meeting.code === 'IN_PROGRESS' && ['Audio', 'Vidéo'].includes(meeting.mode);

  function confirm() {
    if (!pending || busy) return;
    if (pending.step === 'move') {
      onChange({ action: 'reschedule', id: meeting.id, slotId: pending.slot.id });
    } else {
      onChange({ action: pending.step, id: meeting.id });
    }
  }

  return (
    <Page plain={moving} mode={meeting.mode} onBack={back} busy={busy}>
      <Summary meeting={meeting} now={now} />
      {error ? (
        <Notice title={stale ? 'À vérifier' : undefined} message={agendaErrorMessage(error)} />
      ) : null}
      {stale ? (
        <Button label="Relire l’agenda" loading={busy} onPress={onReload} />
      ) : pending ? (
        <ConfirmPanel
          title={pendingTitle(pending, role, now)}
          message={consequence(pending.step, role)}
          confirmLabel={pending.step === 'cancel' ? 'Oui, annuler' : 'Oui, continuer'}
          busy={busy}
          onConfirm={confirm}
          onCancel={() => setPending(undefined)}
        />
      ) : moving ? (
        <Slots
          options={options}
          now={now}
          busy={busy}
          failed={!!error}
          onLoad={onLoadSlots}
          onPick={(slot) => setPending({ step: 'move', slot })}
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {canJoin ? (
            <Button
              label="Ouvrir la salle"
              icon={meeting.mode === 'Audio' ? 'phone' : 'video'}
              loading={busy}
              onPress={onJoin}
            />
          ) : null}
          {steps.map((step, index) => (
            <Button
              key={step}
              variant={lead && index === 0 && !canJoin ? 'primary' : 'outline'}
              label={stepLabel(step, role)}
              disabled={busy}
              onPress={() => {
                if (step === 'move') {
                  setMoving(true);
                  onLoadSlots(1);
                } else {
                  setPending({ step });
                }
              }}
            />
          ))}
          {steps.length ? null : (
            <ProText variant="reading" color="inkMuted">
              Ce rendez-vous ne peut plus être modifié.
            </ProText>
          )}
        </View>
      )}
    </Page>
  );
}

interface PageProps {
  /** La liste des créneaux prend toute la place. */
  plain: boolean;
  mode: string;
  busy: boolean;
  onBack: () => void;
  children: ReactNode;
}

function Page({ plain, mode, busy, onBack, children }: PageProps) {
  if (plain) {
    return (
      <PlainPage onBack={onBack} backDisabled={busy} heading="Rendez-vous">
        {children}
      </PlainPage>
    );
  }
  return (
    <DeskPage
      scene={mode === 'Messages' ? 'bubbles' : 'interview'}
      onBack={onBack}
      backDisabled={busy}
      heading="Agenda"
    >
      {children}
    </DeskPage>
  );
}

function pendingTitle(pending: Pending, role: Role, now: number): string {
  if (pending.step !== 'move') return `${stepLabel(pending.step, role)} ?`;
  const { start } = pending.slot;
  if (start === null) return 'Déplacer ?';
  return `Déplacer à ${timeText(start)}, ${lower(dayName(start, now))} ?`;
}

const tags = {
  wait: { background: 'wait', text: 'onWait' },
  live: { background: 'action', text: 'onAction' },
  set: { background: 'tint', text: 'onTint' },
  free: { background: 'surface', text: 'ink' },
  closed: { background: 'surface', text: 'ink' },
} as const satisfies Record<Look, unknown>;

function Summary({ meeting, now }: { meeting: AgendaEntry; now: number }) {
  const { colors } = useTheme();
  const tag = tags[lookOf(meeting, now)];
  return (
    <View style={{ gap: spacing.xs, paddingBottom: spacing.sm }}>
      <View
        style={{
          alignSelf: 'flex-start',
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xxs,
          borderRadius: radii.small,
          backgroundColor: colors[tag.background],
        }}
      >
        <ProText variant="captionStrong" color={tag.text}>
          {statusLabel(meeting.code)}
        </ProText>
      </View>
      <ProText variant="title">
        {meeting.start === null ? 'Date à préciser' : fullDate(meeting.start, now)}
      </ProText>
      {meeting.start === null ? null : (
        <ProText variant="figure">{timeText(meeting.start)}</ProText>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        {meeting.label ? <Monogram pseudonym={meeting.label} /> : null}
        <View style={{ flex: 1 }}>
          {meeting.label ? <ProText variant="bodyStrong">{meeting.label}</ProText> : null}
          <ProText color={meeting.label ? 'inkMuted' : 'ink'}>{meeting.mode}</ProText>
        </View>
      </View>
    </View>
  );
}

interface SlotsProps {
  options?: AgendaPage;
  now: number;
  busy: boolean;
  failed: boolean;
  onLoad: (page: number) => void;
  onPick: (slot: AgendaEntry) => void;
}

function Slots({ options, now, busy, failed, onLoad, onPick }: SlotsProps) {
  const free = options ? freeSlots(options.entries, now) : [];
  return (
    <View style={{ gap: spacing.md }}>
      <ProText variant="heading">Choisir un autre créneau</ProText>
      {/* Pendant une relecture, l'ancienne page ne se choisit plus. */}
      {busy ? (
        <Loading label="Lecture de vos créneaux" />
      ) : options && !failed ? (
        <>
          {options.partial ? (
            <Notice message="Certains créneaux manquent dans cette liste." />
          ) : null}
          {free.length ? (
            <DayList entries={free} now={now} onOpen={(slot) => () => onPick(slot)} />
          ) : (
            <ProText variant="reading" color="inkMuted">
              {options.page === 1 && !options.next
                ? 'Aucun créneau libre. Ouvrez-en un depuis l’agenda, puis revenez ici.'
                : 'Aucun créneau libre sur cette page.'}
            </ProText>
          )}
          <PageLinks
            page={options.page}
            next={options.next}
            busy={busy}
            onOpenPage={onLoad}
          />
        </>
      ) : (
        <Button variant="outline" label="Lire mes créneaux" onPress={() => onLoad(1)} />
      )}
    </View>
  );
}
