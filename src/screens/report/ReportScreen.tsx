import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ChoiceField,
  DeskPage,
  Notice,
  PlainPage,
  ProText,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { clock } from '../day/dayRules';
import { dateName } from '../finance/financeRules';
import {
  reportErrorMessage,
  reportReasons,
  stopOf,
  stopTitle,
  type ReportedMessage,
  type ReportError,
  type ReportReason,
  type ReportStop,
} from './reportRules';

export interface ReportScreenProps {
  message: ReportedMessage;
  sending?: boolean;
  error?: ReportError;
  /** Le serveur a confirmé l'enregistrement de ce signalement. */
  done?: boolean;
  /** Appelé après la relecture. Un seul essai par appui. */
  onSubmit: (reason: ReportReason) => void;
  /** Revient à la conversation. */
  onBack: () => void;
}

/** Signaler un message reçu à l'équipe de modération. Donner une `key` par message. */
export function ReportScreen({
  message,
  sending = false,
  error,
  done = false,
  onSubmit,
  onBack,
}: ReportScreenProps) {
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [checked, setChecked] = useState(false);
  const [review, setReview] = useState(false);
  // Reste vrai même si une autre erreur suit : un second envoi ferait un doublon.
  const [held, setHeld] = useState<ReportStop>();
  const stop = stopOf(error) ?? held;
  // Bloque un second appui avant que `sending` n'arrive.
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (stopOf(error)) setHeld(stopOf(error));
    if (error && !sending) setReview(false);
  }, [error, sending]);
  useEffect(() => {
    if (!sending) setSent(false);
  }, [sending, error]);

  const busy = sending || sent;
  const back = useCallback(() => {
    if (busy) return;
    if (review && !done && !stop) setReview(false);
    else onBack();
  }, [busy, review, done, stop, onBack]);
  useBack(back);

  if (done) {
    return (
      <DeskPage plain scene="report">
        <View accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
          <ProText variant="title">Signalement enregistré</ProText>
          <ProText variant="reading" color="inkMuted">
            L’équipe de modération pourra examiner ce message. Il reste visible dans la
            conversation.
          </ProText>
        </View>
        <Button label="Retour à la conversation" onPress={onBack} />
      </DeskPage>
    );
  }
  if (stop) {
    return (
      <PlainPage plain onBack={back} backDisabled={busy} heading="Conversation">
        <ProText variant="title" accessibilityLiveRegion="assertive">{stopTitle[stop]}</ProText>
        <Notice message={reportErrorMessage(stop)} />
        <Button label="Retour à la conversation" disabled={busy} onPress={onBack} />
      </PlainPage>
    );
  }
  return (
    <PlainPage plain onBack={back} backDisabled={busy} heading="Conversation">
      <ProText variant="title" accessibilityLiveRegion="polite">
        {review && reason ? 'Vérifier le signalement' : 'Signaler ce message'}
      </ProText>
      <Quoted message={message} />
      {review && reason ? (
        <>
          <View accessible accessibilityLabel={`Motif choisi, ${reason}`}>
            <ProText variant="caption" color="inkMuted">
              Motif
            </ProText>
            <ProText variant="heading" accessibilityRole="text">
              {reason}
            </ProText>
          </View>
          <ProText variant="reading">
            L’équipe de modération pourra lire le message signalé.
          </ProText>
          <View style={{ gap: spacing.sm }}>
            <Button
              label="Envoyer le signalement"
              loading={busy}
              onPress={() => {
                if (busy) return;
                setSent(true);
                onSubmit(reason);
              }}
            />
            <Button variant="outline" label="Modifier" disabled={busy} onPress={back} />
          </View>
        </>
      ) : (
        <>
          {error ? (
            <Notice title="Signalement non envoyé" message={reportErrorMessage(error)} />
          ) : null}
          <ChoiceField
            label="Pourquoi le signaler ?"
            options={reportReasons}
            value={reason}
            onChange={setReason}
            error={checked && !reason ? 'Choisissez un motif.' : undefined}
          />
          <Notice
            title="Une personne semble en danger ?"
            message="Un signalement n’appelle aucun secours. Il sert seulement à la modération."
          />
          <Button
            label="Continuer"
            onPress={() => {
              setChecked(true);
              if (reason) setReview(true);
            }}
          />
        </>
      )}
    </PlainPage>
  );
}

/** Le message concerné, pour ne pas se tromper de ligne. */
function Quoted({ message }: { message: ReportedMessage }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        gap: spacing.xxs,
        padding: spacing.md,
        borderRadius: radii.bubble,
        borderBottomLeftRadius: spacing.xxs,
        backgroundColor: colors.surface,
      }}
    >
      <ProText variant="captionStrong">{message.author ?? 'Personne suivie'}</ProText>
      <ProText>{message.text}</ProText>
      <ProText variant="caption" color="inkMuted">
        {`${dateName(message.time)}, ${clock(message.time)}`}
      </ProText>
    </View>
  );
}
