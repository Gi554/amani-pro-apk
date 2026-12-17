import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ChoiceField,
  ConfirmPanel,
  Notice,
  PlainPage,
  ProText,
  TextField,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { agendaErrorMessage, mustReload, type AgendaError } from './agendaMessages';
import {
  addDays,
  DURATIONS,
  durationText,
  fullDate,
  slotTimes,
  startOfDay,
  timeText,
  type AgendaEntry,
  type SlotChange,
  type SlotDraft,
} from './agendaRules';
import { DayPicker } from './DayPicker';
import { useBack } from './useBack';

export interface SlotScreenProps {
  /** Créneau libre à modifier. Absent : nouveau créneau. */
  slot?: AgendaEntry;
  busy?: boolean;
  error?: AgendaError;
  onChange: (change: SlotChange) => void;
  /** Relit l'agenda après un conflit ou un résultat incertain. */
  onReload: () => void;
  onBack: () => void;
}

const problems = {
  time: 'Écrivez une heure, par exemple 9 h 30.',
  past: 'Choisissez une heure à venir.',
} as const;

const draftOf = (slot: AgendaEntry | undefined, now: number): SlotDraft => {
  if (!slot || slot.start === null || slot.end === null) {
    return { day: addDays(startOfDay(now), 1), time: '', minutes: 45 };
  }
  return {
    day: startOfDay(slot.start),
    time: timeText(slot.start),
    minutes: Math.round((slot.end - slot.start) / 60_000),
  };
};

/** Ouvrir, modifier ou retirer un créneau. Donner une `key` par créneau pour repartir de ses heures. */
export function SlotScreen({
  slot,
  busy = false,
  error,
  onChange,
  onReload,
  onBack,
}: SlotScreenProps) {
  const { colors } = useTheme();
  const now = Date.now();
  const [initial] = useState(() => draftOf(slot, now));
  const [draft, setDraft] = useState(initial);
  const [checked, setChecked] = useState(false);
  const [removing, setRemoving] = useState(false);
  // L'erreur porte sur l'envoi précédent : elle s'efface dès que la saisie change.
  const [edited, setEdited] = useState(false);
  useEffect(() => {
    setEdited(false);
    if (error) setRemoving(false);
  }, [error, busy]);

  const back = useCallback(() => {
    if (busy) return;
    if (removing) setRemoving(false);
    else onBack();
  }, [busy, removing, onBack]);
  useBack(back);

  const stale = mustReload(error);
  const shown = error && (stale || !edited) ? error : undefined;
  const times = slotTimes(draft, now);
  const problem = 'problem' in times ? times.problem : undefined;
  const unchanged =
    draft.day === initial.day && draft.time === initial.time && draft.minutes === initial.minutes;
  const durations = [...new Set([...DURATIONS, initial.minutes])].sort((a, b) => a - b);

  const change = (next: Partial<SlotDraft>) => {
    setDraft({ ...draft, ...next });
    setEdited(true);
  };

  function submit() {
    if (busy) return;
    setChecked(true);
    if ('problem' in times) return;
    onChange(slot ? { action: 'edit', id: slot.id, ...times } : { action: 'create', ...times });
  }

  return (
    <PlainPage onBack={back} backDisabled={busy} heading="Agenda">
      <ProText variant="title">{slot ? 'Modifier le créneau' : 'Ouvrir un créneau'}</ProText>
      {shown ? (
        <Notice title={stale ? 'À vérifier' : undefined} message={agendaErrorMessage(shown)} />
      ) : null}
      {stale ? (
        <Button label="Relire l’agenda" loading={busy} onPress={onReload} />
      ) : removing && slot ? (
        <ConfirmPanel
          title="Retirer ce créneau ?"
          message="Il ne pourra plus être réservé."
          confirmLabel="Oui, retirer"
          busy={busy}
          onConfirm={() => onChange({ action: 'remove', id: slot.id })}
          onCancel={() => setRemoving(false)}
        />
      ) : (
        <>
          <DayPicker
            value={draft.day}
            now={now}
            disabled={busy}
            onChange={(day) => change({ day })}
          />
          <TextField
            label="Heure de début"
            hint="À l’heure de votre téléphone, par exemple 9 h 30."
            value={draft.time}
            onChangeText={(time) => change({ time })}
            error={checked && problem ? problems[problem] : undefined}
            disabled={busy}
            autoCorrect={false}
            maxLength={8}
          />
          <ChoiceField
            label="Durée"
            options={durations.map((minutes) => ({
              value: `${minutes}`,
              label: durationText(minutes),
            }))}
            value={`${draft.minutes}`}
            disabled={busy}
            onChange={(minutes) => change({ minutes: Number(minutes) })}
          />
          {'problem' in times ? null : (
            <View
              accessible
              accessibilityLiveRegion="polite"
              style={{ padding: spacing.md, borderRadius: radii.field, backgroundColor: colors.tint }}
            >
              <ProText color="onTint">{fullDate(times.start, now)}</ProText>
              <ProText variant="heading" accessibilityRole="text" color="onTint">
                {`${timeText(times.start)} à ${timeText(times.end)}`}
              </ProText>
            </View>
          )}
          <Button
            label={slot ? 'Enregistrer' : 'Publier ce créneau'}
            loading={busy}
            disabled={!!slot && unchanged}
            onPress={submit}
          />
          {slot ? (
            <Button
              variant="outline"
              label="Retirer ce créneau"
              disabled={busy}
              onPress={() => setRemoving(true)}
            />
          ) : null}
        </>
      )}
    </PlainPage>
  );
}
