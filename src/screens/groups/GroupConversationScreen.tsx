import { useHistoryWindow } from '../messages/useHistoryWindow';
import { Fragment, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  DeskPicture,
  IconButton,
  Loading,
  Notice,
  ConnectionBanner,
  UncertainSend,
  ProText,
  useBack,
} from '../../components';
import { borders, spacing, useTheme } from '../../theme';
import { dayName } from '../agenda/agendaRules';
import { clock } from '../day/dayRules';
import { attemptText } from '../messages/chatMessages';
import { attemptOf, byDay, verdictOf, type Attempt } from '../messages/chatRules';
import { TextComposer } from '../messages/Composer';
import { MessageBubble } from '../messages/MessageBubble';
import { groupErrorMessage, people, type GroupError } from './groupMessages';
import { canWrite, type Group, type GroupMessage } from './groupRules';

export interface GroupConversationScreenProps {
  group: Group;
  onReport?: (id: string) => void;
  /** Objet de la dernière lecture, sans le recopier. `undefined` pendant l'ouverture. */
  messages?: readonly GroupMessage[];
  /** Les nouveaux messages arrivent seuls. Sinon, un bouton permet d'actualiser. */
  live?: boolean;
  busy?: boolean;
  error?: GroupError;
  /** Brouillon de ce groupe et de ce compte. */
  draft: string;
  onChangeDraft: (text: string) => void;
  /** Un seul essai par appui. Vider le brouillon seulement quand l'envoi est confirmé. */
  onSend: (text: string) => void;
  onReload: () => void;
  covered?: boolean;
  onBack: () => void;
}

const NEAR_END = 80;

/** Discussion d'un groupe. Texte seulement. Donner une `key` par groupe. */
export function GroupConversationScreen({
  group,
  messages: received,
  onReport,
  live,
  busy = false,
  error,
  draft,
  onChangeDraft,
  onSend,
  onReload,
  covered = false,
  onBack,
}: GroupConversationScreenProps) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  useBack(onBack, !covered);

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const atEnd = useRef(true);
  const last = useRef<Attempt>(undefined);
  const [doubt, setDoubt] = useState<{ attempt: Attempt; seen?: readonly GroupMessage[] }>();
  // Un envoi sans réponse reste douteux jusqu'à une nouvelle lecture de la discussion.
  useEffect(() => {
    const uncertain = error === 'group-message-check' || error === 'group-check';
    if (uncertain && last.current) setDoubt({ attempt: last.current, seen: received });
  }, [error]);

  const closed = error === 'chat-access' || error === 'denied';
  const open = closed ? undefined : received;
  const messages = useMemo(() => (open ?? []).map((message) => ({
    ...message,
    mine: message.mine === true,
    audio: false,
    body: message.text,
  })), [open]);
  const { visible, showEarlier } = useHistoryWindow(messages, atEnd);
  const verdict = doubt && verdictOf(doubt.attempt, messages, !!open && open !== doubt.seen);
  const pending = doubt?.attempt.text === draft.trim();
  const held = verdict === 'unknown' || (verdict === 'found' && pending);
  const writable = canWrite(group);

  function send() {
    const text = draft.trim();
    if (busy || held || !text || !writable) return;
    last.current = attemptOf('text', messages, text);
    atEnd.current = true;
    setDoubt(undefined);
    onSend(text);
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
        <View style={{ flex: 1 }}>
          <ProText variant="bodyStrong" accessibilityRole="header">
            {group.title}
          </ProText>
          <ProText variant="caption" color="inkMuted">
            {`${people(group.members.length)}, ${group.live ? 'séance en cours' : 'hors séance'}`}
          </ProText>
        </View>
        {open && !live ? (
          <IconButton
            icon="flip"
            label="Actualiser la discussion"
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
        // Suit la discussion, sans déranger une lecture plus haut.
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
            byDay(visible).map(({ day, messages: list }) => (
              <Fragment key={day}>
                <ProText
                  variant="caption"
                  color="inkMuted"
                  align="center"
                  accessibilityRole="header"
                  style={{ paddingVertical: spacing.xs }}
                >
                  {dayName(day, Date.now())}
                </ProText>
                {(list as typeof messages).map((message) => (
                  <MessageBubble
                    key={message.id}
                    onReport={onReport && (() => onReport(message.id))}
                    mine={message.mine}
                    author={message.author}
                    time={clock(message.time)}
                  >
                    {message.body}
                  </MessageBubble>
                ))}
              </Fragment>
            ))
          ) : (
            <View style={{ gap: spacing.md }}>
              <DeskPicture scene="voices" />
              <ProText variant="heading">Aucun message pour l’instant</ProText>
              <ProText variant="reading" color="inkMuted">
                Les messages du groupe s’afficheront ici.
              </ProText>
            </View>
          )
        ) : error ? (
          <>
            <Notice
              title={closed ? 'Discussion fermée' : 'Discussion indisponible'}
              message={groupErrorMessage(error)}
            />
            <DeskPicture scene={closed ? 'locked' : 'unplugged'} />
            {closed ? null : <Button label="Réessayer" loading={busy} onPress={onReload} />}
          </>
        ) : (
          <Loading label="Ouverture de la discussion" />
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
          }}
        >
          {verdict === 'unknown' ? (
            <UncertainSend kind="message" checking={busy} onCheck={onReload} />
          ) : verdict && pending ? (
            <Notice
              icon={verdict === 'found' ? 'check' : 'alert'}
              message={attemptText.text[verdict]}
              action={
                verdict === 'found'
                  ? {
                      label: attemptText.text.clear,
                      onPress: () => {
                        onChangeDraft('');
                        setDoubt(undefined);
                      },
                      disabled: busy,
                    }
                  : undefined
              }
            />
          ) : error ? (
            <Notice message={groupErrorMessage(error)} />
          ) : null}
          {writable ? (
            <>
              <ProText variant="caption" color="inkMuted">
                {group.members.length === 1
                  ? 'Le participant lira ce message'
                  : `Les ${group.members.length} participants liront ce message`}
              </ProText>
              <TextComposer
                draft={draft}
                onChangeDraft={onChangeDraft}
                busy={busy}
                held={held}
                onSend={send}
              />
            </>
          ) : (
            <ProText color="inkMuted">
              {group.archived
                ? 'Ce groupe est archivé. Vous pouvez relire les messages.'
                : group.live
                  ? 'Ajoutez une personne pour écrire au groupe.'
                  : 'Ouvrez la séance pour écrire au groupe.'}
            </ProText>
          )}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
