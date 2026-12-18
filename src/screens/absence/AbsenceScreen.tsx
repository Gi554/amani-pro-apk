import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskPage,
  Icon,
  Loading,
  Monogram,
  Notice,
  PlainPage,
  ProText,
  useBack,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { addDays, fullDate, startOfDay } from '../agenda/agendaRules';
import { DayPicker } from '../agenda/DayPicker';
import { clock } from '../day/dayRules';
import { agendaErrorMessage, type AgendaError } from '../agenda/agendaMessages';
import {
  checkRange,
  dayCount,
  MAX_DAYS,
  type AbsenceCheck,
  type AbsenceItem,
  type AbsenceRange,
  type AbsenceResult,
} from './absenceRules';

export interface AbsenceScreenProps {
  /** Résultat de la lecture de l'agenda pour la période demandée. */
  check?: AbsenceCheck;
  checking?: boolean;
  applying?: boolean;
  error?: AgendaError;
  /** Réponse du serveur, créneau par créneau. */
  result?: AbsenceResult;
  /** Lit toutes les pages de créneaux et de rendez-vous de la période. */
  onCheck: (range: AbsenceRange) => void;
  /** Retire ces créneaux libres. Les rendez-vous ne sont jamais touchés. */
  onApply: (range: AbsenceRange, slotIds: readonly number[]) => void;
  onOpenMeeting?: (id: number) => void;
  onBack: () => void;
}

const problems = {
  order: 'Le dernier jour doit venir après le premier.',
  past: 'Choisissez une période à venir.',
  long: `Choisissez ${MAX_DAYS} jours au plus.`,
} as const;

type Step = 'dates' | 'review';

/** Prévoir une absence : choisir les dates, relire, puis retirer les créneaux libres. */
export function AbsenceScreen({
  check,
  checking = false,
  applying = false,
  error,
  result,
  onCheck,
  onApply,
  onOpenMeeting,
  onBack,
}: AbsenceScreenProps) {
  const today = startOfDay(Date.now());
  const [range, setRange] = useState<AbsenceRange>(() => ({
    from: addDays(today, 1),
    to: addDays(today, 7),
  }));
  const [step, setStep] = useState<Step>('dates');
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (error) setConfirming(false);
  }, [error]);

  const busy = checking || applying;
  // Une lecture d'une autre période ne vaut pas pour celle-ci.
  const fresh =
    check && check.range.from === range.from && check.range.to === range.to ? check : undefined;
  const problem = checkRange(range, today);
  const back = useCallback(() => {
    if (busy) return;
    if (confirming) setConfirming(false);
    else if (step === 'review' && !result) setStep('dates');
    else onBack();
  }, [busy, confirming, step, result, onBack]);
  useBack(back);

  if (result) {
    return (
      <DeskPage scene="leave">
        <View accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
          <ProText variant="title">
            {result.left ? 'Agenda à vérifier' : 'Créneaux retirés'}
          </ProText>
          <ProText variant="reading" color="inkMuted">
            {result.closed === 0
              ? 'Aucun retrait n’a été confirmé.'
              : result.closed === 1
                ? '1 créneau libre a été retiré.'
                : `${result.closed} créneaux libres ont été retirés.`}
          </ProText>
        </View>
        {result.left ? (
          <Notice
            message={
              result.left === 1
                ? '1 créneau est peut-être encore ouvert. Relisez votre agenda.'
                : `${result.left} créneaux sont peut-être encore ouverts. Relisez votre agenda.`
            }
          />
        ) : null}
        <ProText variant="reading">Les créneaux créés plus tard resteront ouverts.</ProText>
        {fresh?.meetings.length ? (
          <ProText variant="reading">
            Les rendez-vous déjà pris pendant cette période sont toujours prévus.
          </ProText>
        ) : null}
        <Button label="Retour à l’agenda" onPress={onBack} />
      </DeskPage>
    );
  }

  if (step === 'review') {
    return (
      <PlainPage onBack={back} backDisabled={busy} heading="Prévoir une absence">
        <ProText variant="title">{period(range, today)}</ProText>
        {error ? <Notice message={agendaErrorMessage(error)} /> : null}
        {!fresh ? (
          checking ? (
            <Loading label="Lecture de votre agenda" />
          ) : (
            <Button label="Relire mon agenda" onPress={() => onCheck(range)} />
          )
        ) : (
          <Review
            check={fresh}
            busy={busy}
            confirming={confirming}
            applying={applying}
            onOpenMeeting={onOpenMeeting}
            onAsk={() => setConfirming(true)}
            onCancel={() => setConfirming(false)}
            onConfirm={() =>
              onApply(
                range,
                fresh.slots.map(({ id }) => id),
              )
            }
            onReload={() => onCheck(range)}
          />
        )}
      </PlainPage>
    );
  }

  return (
    <PlainPage onBack={back} heading="Agenda">
      <ProText variant="title">Prévoir une absence</ProText>
      <ProText variant="reading" color="inkMuted">
        Vos créneaux libres de cette période seront retirés. Les rendez-vous déjà pris ne changent
        pas.
      </ProText>
      <DayPicker
        label="Premier jour"
        value={range.from}
        now={today}
        onChange={(from) => setRange((value) => ({ from, to: Math.max(from, value.to) }))}
      />
      <DayPicker
        label="Dernier jour"
        value={range.to}
        now={today}
        onChange={(to) => setRange((value) => ({ ...value, to }))}
      />
      {problem ? (
        <Notice message={problems[problem]} />
      ) : (
        <ProText variant="bodyStrong">
          {dayCount(range) === 1 ? '1 jour' : `${dayCount(range)} jours`}
        </ProText>
      )}
      <Button
        label="Voir ce qui change"
        disabled={!!problem}
        onPress={() => {
          setStep('review');
          if (!fresh) onCheck(range);
        }}
      />
    </PlainPage>
  );
}

const period = (range: AbsenceRange, now: number): string =>
  range.from === range.to
    ? fullDate(range.from, now)
    : `Du ${fullDate(range.from, now).toLowerCase()} au ${fullDate(range.to, now).toLowerCase()}`;

interface ReviewProps {
  check: AbsenceCheck;
  busy: boolean;
  confirming: boolean;
  applying: boolean;
  onOpenMeeting?: (id: number) => void;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onReload: () => void;
}

function Review({
  check,
  busy,
  confirming,
  applying,
  onOpenMeeting,
  onAsk,
  onCancel,
  onConfirm,
  onReload,
}: ReviewProps) {
  const { colors } = useTheme();
  const { slots, meetings, complete } = check;
  return (
    <>
      <View
        accessible
        style={{
          gap: spacing.xxs,
          padding: spacing.md,
          borderRadius: radii.page,
          backgroundColor: colors.surface,
        }}
      >
        <ProText variant="heading" accessibilityRole="text">
          {slots.length === 0
            ? 'Aucun créneau libre'
            : slots.length === 1
              ? '1 créneau libre à retirer'
              : `${slots.length} créneaux libres à retirer`}
        </ProText>
        {slots.length ? (
          <ProText color="inkMuted">Personne ne pourra plus les réserver.</ProText>
        ) : null}
      </View>
      {meetings.length ? (
        <View style={{ gap: spacing.xs }}>
          <ProText variant="heading">
            {meetings.length === 1
              ? '1 rendez-vous déjà pris'
              : `${meetings.length} rendez-vous déjà pris`}
          </ProText>
          <ProText>
            Ils restent prévus. Prévenez les personnes, ou déplacez ces rendez-vous vous-même depuis
            l’agenda.
          </ProText>
          {meetings.map((meeting) => (
            <MeetingRow
              key={meeting.id}
              meeting={meeting}
              disabled={busy}
              onPress={onOpenMeeting && (() => onOpenMeeting(meeting.id))}
            />
          ))}
        </View>
      ) : (
        <ProText>Aucun rendez-vous pris pendant cette période.</ProText>
      )}
      {!complete ? (
        <>
          <Notice message="Une partie de votre agenda n’a pas pu être lue. Relisez-le avant de bloquer cette période." />
          <Button label="Relire mon agenda" loading={busy} onPress={onReload} />
        </>
      ) : confirming ? (
        <ConfirmPanel
          title="Retirer ces créneaux ?"
          message="Ils ne pourront plus être réservés. Les rendez-vous déjà pris ne changent pas."
          confirmLabel="Oui, retirer"
          busy={applying}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      ) : slots.length ? (
        <Button label="Retirer les créneaux libres" disabled={busy} onPress={onAsk} />
      ) : (
        <ProText color="inkMuted">Rien à retirer : cette période n’a aucun créneau libre.</ProText>
      )}
    </>
  );
}

interface MeetingRowProps {
  meeting: AbsenceItem;
  disabled: boolean;
  onPress?: () => void;
}

function MeetingRow({ meeting, disabled, onPress }: MeetingRowProps) {
  const { colors } = useTheme();
  const when =
    meeting.start === null
      ? 'Heure inconnue'
      : `${fullDate(meeting.start, Date.now())}, ${clock(meeting.start)}`;
  const name = meeting.label ?? 'Personne suivie';
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[name, when, meeting.mode].filter(Boolean).join('. ')}
      disabled={disabled || !onPress}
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
      <Monogram pseudonym={meeting.label} />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{name}</ProText>
        <ProText variant="caption" color="inkMuted">
          {[when, meeting.mode].filter(Boolean).join(', ')}
        </ProText>
      </View>
      {onPress ? <Icon name="chevron" /> : null}
    </Pressable>
  );
}
