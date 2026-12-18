import { useHistoryWindow } from './useHistoryWindow';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  DeskPicture,
  IconButton,
  Loading,
  Monogram,
  Notice,
  ConnectionBanner,
  UncertainSend,
  ProText,
  useBack,
} from '../../components';
import { borders, spacing, useTheme } from '../../theme';
import { dayName } from '../agenda/agendaRules';
import { clock } from '../day/dayRules';
import { attemptText, chatErrorMessage, type ChatError } from './chatMessages';
import {
  attemptOf,
  byDay,
  verdictOf,
  type Attempt,
  type Chat,
  type ChatFile,
  type ChatMessage,
} from './chatRules';
import {
  FileComposer,
  RecorderProblem,
  TextComposer,
  VoiceComposer,
  type Recorder,
} from './Composer';
import { MessageBubble } from './MessageBubble';

export type { Recorder } from './Composer';

export interface ConversationScreenProps {
  /** Objet renvoyé par la dernière lecture, sans le recopier. `undefined` pendant l'ouverture. */
  chat?: Chat;
  /** Les nouveaux messages arrivent seuls. */
  live?: boolean;
  /** Lecture ou envoi en cours. */
  busy?: boolean;
  error?: ChatError;
  /** Brouillon de cette conversation et de ce compte. */
  draft: string;
  onChangeDraft: (text: string) => void;
  /** Un seul essai par appui. Vider le brouillon seulement quand l'envoi est confirmé. */
  onSend: (text: string) => void;
  onReload: () => void;
  /** Dessine un vocal reçu ou envoyé, avec `VoiceMessage`. */
  renderVoice: (message: ChatMessage) => ReactNode;
  renderAttachment?: (message: ChatMessage) => ReactNode;
  onReport?: (id: string) => void;
  /** Absent si le micro n'est pas disponible. */
  recorder?: Recorder;
  /** Fichier choisi, pas encore envoyé. */
  file?: ChatFile;
  onPickFile?: () => void;
  onSendFile?: () => void;
  onRemoveFile?: () => void;
  onOpenSettings?: () => void;
  covered?: boolean;
  onBack: () => void;
}

const NEAR_END = 80;

/** Conversation privée. À monter avec une `key` par conversation. */
export function ConversationScreen({
  chat,
  live,
  busy = false,
  error,
  draft,
  onChangeDraft,
  onSend,
  onReload,
  renderVoice,
  renderAttachment,
  onReport,
  recorder,
  file,
  onPickFile,
  onSendFile,
  onRemoveFile,
  onOpenSettings,
  covered = false,
  onBack,
}: ConversationScreenProps) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  useBack(onBack, !covered);

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const atEnd = useRef(true);
  const last = useRef<Attempt>(undefined);
  const [sending, setSending] = useState(false);
  const [doubt, setDoubt] = useState<{ attempt: Attempt; chat?: Chat }>();
  useEffect(() => {
    if (!busy) setSending(false);
  }, [busy]);
  // Un envoi sans réponse reste douteux jusqu'à une nouvelle lecture de la conversation.
  useEffect(() => {
    if (error === 'chat-check' && last.current) setDoubt({ attempt: last.current, chat });
  }, [error]);

  const closed = error === 'chat-access' || error === 'denied';
  const open = closed ? undefined : chat;
  const messages = open?.messages ?? [];
  const { visible, showEarlier } = useHistoryWindow(messages, atEnd);
  const verdict = doubt && verdictOf(doubt.attempt, messages, !!open && open !== doubt.chat);
  const recording = !!recorder && !['idle', 'error'].includes(recorder.state.phase);
  const mode: Attempt['kind'] = file ? 'file' : recording ? 'voice' : 'text';
  // Le doute ne porte que sur ce qui est encore prêt à partir.
  const pending =
    doubt?.attempt.kind === mode && (mode !== 'text' || doubt.attempt.text === draft.trim());
  const held = verdict === 'unknown' || (verdict === 'found' && pending);

  function send(kind: Attempt['kind'], action: (() => void) | undefined, text = '') {
    if (busy || held || !action) return;
    last.current = attemptOf(kind, messages, text, file?.type);
    atEnd.current = true;
    setDoubt(undefined);
    setSending(true);
    action();
  }
  function clear() {
    if (mode === 'file') onRemoveFile?.();
    else if (mode === 'voice') recorder?.onCancel();
    else onChangeDraft('');
    setDoubt(undefined);
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.paper }}
    >
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
          borderBottomWidth: borders.line,
          borderBottomColor: colors.line,
        }}
      >
        <IconButton icon="back" label="Retour" onPress={onBack} />
        {chat ? <Monogram pseudonym={chat.label} /> : null}
        <View style={{ flex: 1, paddingLeft: spacing.xxs }}>
          <ProText variant="bodyStrong" accessibilityRole="header">
            {chat?.label ?? 'Conversation'}
          </ProText>
          {open ? (
            <ProText variant="caption" color="inkMuted" accessibilityLiveRegion="polite">
              {live ? 'En direct' : 'Connexion au direct'}
            </ProText>
          ) : null}
        </View>
        {open && !live ? (
          <IconButton
            icon="flip"
            label="Actualiser la conversation"
            disabled={busy}
            onPress={onReload}
          />
        ) : null}
      </View>
      {open && live === false && verdict !== 'unknown' ? <ConnectionBanner state="reconnecting" /> : null}
      <ScrollView
        ref={scroll}
        maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, gap: spacing.sm, padding: spacing.md }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={100}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          atEnd.current =
            contentOffset.y + layoutMeasurement.height >= contentSize.height - NEAR_END;
        }}
        // Suit la conversation, sans déranger une lecture plus haut.
        onContentSizeChange={() => {
          if (atEnd.current) scroll.current?.scrollToEnd({ animated: false });
        }}
      >
        <View collapsable={false}>
          {showEarlier ? <Button label="Afficher les messages précédents" onPress={showEarlier} /> : null}
          {open && onReport && visible.some(message => !message.mine) ? (
            <ProText variant="caption" color="inkMuted" align="center">
              Pour signaler un message reçu, appuyez longuement dessus.
            </ProText>
          ) : null}
        </View>
        {open ? (
          messages.length ? (
            <Thread onReport={onReport} messages={visible} renderVoice={renderVoice} renderAttachment={renderAttachment} />
          ) : (
            <View style={{ gap: spacing.md }}>
              <DeskPicture scene="bubbles" />
              <ProText variant="heading">Aucun message pour l’instant</ProText>
              <ProText variant="reading" color="inkMuted">
                Écrivez le premier message, ou attendez que cette personne vous écrive.
              </ProText>
            </View>
          )
        ) : error ? (
          <>
            <Notice
              title={closed ? 'Conversation fermée' : 'Conversation indisponible'}
              message={chatErrorMessage(error)}
            />
            <DeskPicture scene={closed ? 'locked' : 'unplugged'} />
            {closed ? null : <Button label="Réessayer" loading={busy} onPress={onReload} />}
          </>
        ) : (
          <Loading label="Ouverture de la conversation" />
        )}
      </ScrollView>
      {open ? (
        <View
          style={{
            gap: spacing.sm,
            padding: spacing.md,
            paddingBottom: spacing.md + insets.bottom,
            borderTopWidth: borders.line,
            borderTopColor: colors.line,
            backgroundColor: colors.paper,
          }}
        >
          {verdict === 'unknown' ? (
            <UncertainSend kind="message" checking={busy} onCheck={onReload} />
          ) : doubt && verdict && pending ? (
            <Notice
              icon={verdict === 'found' ? 'check' : 'alert'}
              message={attemptText[doubt.attempt.kind][verdict]}
              action={
                verdict === 'found'
                  ? { label: attemptText[mode].clear, onPress: clear, disabled: busy }
                  : undefined
              }
            />
          ) : error && error !== 'chat-check' ? (
            <Notice message={chatErrorMessage(error)} />
          ) : null}
          {recorder ? (
            <RecorderProblem state={recorder.state} onOpenSettings={onOpenSettings} />
          ) : null}
          {sending ? (
            <ProText variant="caption" color="inkMuted" accessibilityLiveRegion="polite">
              Envoi en cours
            </ProText>
          ) : null}
          {file ? (
            <FileComposer
              file={file}
              busy={busy}
              held={held}
              sending={sending}
              onSend={() => send('file', onSendFile)}
              onRemove={() => {
                if (verdict !== 'unknown') setDoubt(undefined);
                onRemoveFile?.();
              }}
            />
          ) : recorder && recording ? (
            <VoiceComposer
              recorder={recorder}
              busy={busy}
              held={held}
              onSend={() => send('voice', recorder.onSend)}
            />
          ) : (
            <TextComposer
              draft={draft}
              onChangeDraft={onChangeDraft}
              busy={busy}
              held={held}
              onSend={() => send('text', () => onSend(draft.trim()), draft)}
              onPick={onPickFile}
              recorder={recorder}
            />
          )}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

interface ThreadProps {
  messages: readonly ChatMessage[];
  renderVoice: (message: ChatMessage) => ReactNode;
  renderAttachment?: (message: ChatMessage) => ReactNode;
  onReport?: (id: string) => void;
}

function Thread({ messages, renderVoice, renderAttachment, onReport }: ThreadProps) {
  const now = Date.now();
  return byDay(messages).map(({ day, messages: list }) => (
    <Fragment key={day}>
      <ProText
        variant="caption"
        color="inkMuted"
        align="center"
        accessibilityRole="header"
        style={{ paddingVertical: spacing.xs }}
      >
        {dayName(day, now)}
      </ProText>
      {list.map((message) => (
        <MessageBubble onReport={onReport && (() => onReport(message.id))} key={message.id} mine={message.mine} time={clock(message.time)}>
          {message.audio ? renderVoice(message) : message.attachment && renderAttachment ? renderAttachment(message) : message.body}
        </MessageBubble>
      ))}
    </Fragment>
  ));
}
