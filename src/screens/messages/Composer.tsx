import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, TextInput, View } from 'react-native';
import { Button, describeDocument, Icon, IconButton, Notice, ProText } from '../../components';
import { borders, radii, sizes, spacing, typography, useTheme } from '../../theme';
import { recorderMessage } from './chatMessages';
import { duration, spokenDuration, type ChatFile, type RecorderState } from './chatRules';

export interface Recorder {
  state: RecorderState;
  limitMs: number;
  onStart: () => void;
  onFinish: () => void;
  /** Supprime le vocal en cours ou prêt. */
  onCancel: () => void;
  /** Envoie le vocal prêt. Un seul essai par appui. */
  onSend: () => void;
  /** Écoute ou suspend le vocal prêt. */
  onListen?: () => void;
}

export interface TextComposerProps {
  draft: string;
  onChangeDraft: (text: string) => void;
  busy: boolean;
  /** Envoi retenu tant que la conversation n'est pas relue. */
  held: boolean;
  onSend: () => void;
  onPick?: () => void;
  recorder?: Recorder;
}

export function TextComposer({
  draft,
  onChangeDraft,
  busy,
  held,
  onSend,
  onPick,
  recorder,
}: TextComposerProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const empty = !draft.trim();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs }}>
      {onPick ? (
        <View style={{ height: sizes.field, justifyContent: 'center', marginLeft: -spacing.sm }}>
          <IconButton
            icon="attach"
            label="Joindre un fichier"
            disabled={busy || held}
            onPress={onPick}
          />
        </View>
      ) : null}
      <TextInput
        accessibilityLabel="Votre message"
        placeholder="Écrire"
        placeholderTextColor={colors.inkMuted}
        selectionColor={colors.action}
        multiline
        maxFontSizeMultiplier={2}
        value={draft}
        // Le champ garde le clavier ouvert, mais rien ne change pendant un envoi.
        onChangeText={(text) => {
          if (!busy) onChangeDraft(text);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          flex: 1,
          minHeight: sizes.field,
          maxHeight: 148,
          margin: focused ? 0 : borders.focus - borders.control,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderWidth: focused ? borders.focus : borders.control,
          borderColor: focused ? colors.action : colors.control,
          borderRadius: radii.field,
          color: colors.ink,
          fontFamily: typography.body.fontFamily,
          fontSize: typography.body.fontSize,
          textAlignVertical: 'center',
        }}
      />
      {empty && recorder ? (
        <IconButton
          solid
          icon="mic"
          label="Enregistrer un vocal"
          disabled={busy || held || recorder.state.phase === 'permission'}
          onPress={recorder.onStart}
        />
      ) : (
        <IconButton
          solid
          icon="send"
          label="Envoyer"
          disabled={busy || held || empty}
          onPress={onSend}
        />
      )}
    </View>
  );
}

export interface FileComposerProps {
  file: ChatFile;
  busy: boolean;
  held: boolean;
  sending: boolean;
  onSend: () => void;
  onRemove: () => void;
}

/** Rien ne part au choix du fichier : il faut relire son nom, puis confirmer. */
export function FileComposer({
  file,
  busy,
  held,
  sending,
  onSend,
  onRemove,
}: FileComposerProps) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {file.uri && file.type.startsWith('image/') ? (
          <Image
            source={{ uri: file.uri }}
            accessibilityLabel="Aperçu de l’image"
            style={{
              width: sizes.row,
              height: sizes.row,
              borderRadius: radii.field,
              backgroundColor: colors.surface,
            }}
          />
        ) : (
          <Icon name={file.type.startsWith('image/') ? 'image' : 'attach'} />
        )}
        <View accessible style={{ flex: 1 }}>
          <ProText variant="bodyStrong" numberOfLines={2}>
            {file.name}
          </ProText>
          <ProText variant="caption" color="inkMuted">
            {describeDocument(file.type, file.size)}
          </ProText>
        </View>
        <IconButton
          icon="close"
          label="Retirer la pièce jointe"
          disabled={busy}
          onPress={onRemove}
        />
      </View>
      <Button
        label="Envoyer la pièce jointe"
        icon="send"
        loading={sending}
        disabled={busy || held}
        onPress={onSend}
      />
    </View>
  );
}

export interface VoiceComposerProps {
  recorder: Recorder;
  busy: boolean;
  held: boolean;
  onSend: () => void;
}

export function VoiceComposer({ recorder, busy, held, onSend }: VoiceComposerProps) {
  const { colors } = useTheme();
  const { state } = recorder;
  if (state.phase === 'recording') return <Recording recorder={recorder} />;
  if (state.phase === 'ready' || state.phase === 'sending') {
    const sending = state.phase === 'sending';
    const length = state.clip.durationMs;
    return (
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="mic" />
          <View
            accessible
            accessibilityLabel={`Vocal prêt, ${spokenDuration(length)}`}
            style={{ flex: 1 }}
          >
            <ProText variant="bodyStrong">Vocal prêt</ProText>
            <ProText variant="caption" color="inkMuted">
              {duration(length)}
            </ProText>
          </View>
          <IconButton
            icon="close"
            label="Supprimer le vocal"
            disabled={busy || sending}
            onPress={recorder.onCancel}
          />
        </View>
        {recorder.onListen ? (
          <Button
            variant="outline"
            icon="play"
            label="Écouter ou suspendre"
            disabled={busy || sending}
            onPress={recorder.onListen}
          />
        ) : null}
        <Button
          label="Envoyer le vocal"
          icon="send"
          loading={sending}
          disabled={busy || held}
          onPress={onSend}
        />
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityState={{ busy: true }}
      style={{
        minHeight: sizes.field,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}
    >
      <ActivityIndicator color={colors.action} />
      <ProText style={{ flex: 1 }}>Préparation du vocal</ProText>
    </View>
  );
}

function Recording({ recorder }: { recorder: Recorder }) {
  const [start] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - start), 500);
    return () => clearInterval(timer);
  }, [start]);
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="mic" />
        <View style={{ flex: 1 }}>
          <ProText variant="bodyStrong" accessibilityLiveRegion="polite">
            Enregistrement en cours
          </ProText>
          <ProText variant="caption" color="inkMuted">
            {`${duration(Math.min(elapsed, recorder.limitMs))} sur ${duration(recorder.limitMs)}`}
          </ProText>
        </View>
        <IconButton icon="close" label="Supprimer le vocal" onPress={recorder.onCancel} />
      </View>
      <Button label="Terminer l’enregistrement" onPress={recorder.onFinish} />
    </View>
  );
}

export function RecorderProblem({
  state,
  onOpenSettings,
}: {
  state: RecorderState;
  onOpenSettings?: () => void;
}) {
  if (state.phase !== 'error') return null;
  return (
    <Notice
      message={recorderMessage[state.reason]}
      action={
        state.reason === 'permission' && onOpenSettings
          ? { label: 'Ouvrir les réglages', onPress: onOpenSettings }
          : undefined
      }
    />
  );
}
