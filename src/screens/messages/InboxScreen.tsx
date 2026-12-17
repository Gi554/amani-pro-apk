import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import {
  Button,
  Counter,
  DeskHeader,
  DeskPicture,
  Icon,
  Loading,
  Monogram,
  Notice,
  PageLinks,
  ProText,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { chatErrorMessage, peopleLink, type ChatError } from './chatMessages';
import { threadDetail, threadName, type InboxPage, type InboxThread, type Role } from './chatRules';

export interface InboxScreenProps {
  role: Role;
  /** `undefined` tant que rien n'a été lu. */
  inbox?: InboxPage;
  refreshing?: boolean;
  error?: ChatError;
  onOpenPage: (page: number) => void;
  onOpenThread: (id: string) => void;
  onOpenPeople?: () => void;
}

/** Onglet Messages. À placer dans `WorkspaceFrame`. */
export function InboxScreen({
  role,
  inbox,
  refreshing = false,
  error,
  onOpenPage,
  onOpenThread,
  onOpenPeople,
}: InboxScreenProps) {
  const { colors } = useTheme();
  const refresh = () => onOpenPage(inbox?.page ?? 1);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing && !!inbox} onRefresh={refresh} />}
    >
      <DeskHeader title="Messages" summary="Vos échanges privés" object="envelope" />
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
        {error ? (
          <Notice
            title={inbox ? 'Messages non actualisés' : 'Messages indisponibles'}
            message={chatErrorMessage(error)}
          />
        ) : null}
        {inbox?.threads.length ? (
          <View>
            {inbox.threads.map((thread) => (
              <ThreadRow key={thread.id} thread={thread} onPress={() => onOpenThread(thread.id)} />
            ))}
          </View>
        ) : inbox ? (
          inbox.page === 1 && !inbox.more ? (
            <View style={{ gap: spacing.md }}>
              <DeskPicture scene="letters" />
              <ProText variant="heading">Aucun message</ProText>
              <ProText variant="reading" color="inkMuted">
                Les échanges avec les personnes que vous suivez apparaîtront ici.
              </ProText>
              {onOpenPeople ? <Button label={peopleLink[role]} onPress={onOpenPeople} /> : null}
            </View>
          ) : (
            <ProText variant="reading">Rien sur cette page.</ProText>
          )
        ) : null}
        {inbox ? (
          <PageLinks
            page={inbox.page}
            next={inbox.more}
            busy={refreshing}
            onOpenPage={onOpenPage}
          />
        ) : error ? (
          <DeskPicture scene="unplugged" />
        ) : (
          <Loading label="Lecture de vos messages" />
        )}
        {refreshing && !inbox ? null : (
          <Button
            variant="outline"
            label={error ? 'Réessayer' : 'Actualiser'}
            loading={refreshing}
            onPress={refresh}
          />
        )}
      </View>
    </ScrollView>
  );
}

function ThreadRow({ thread, onPress }: { thread: InboxThread; onPress: () => void }) {
  const { colors } = useTheme();
  const name = threadName(thread);
  const detail = threadDetail(thread);
  const strong = !!thread.unread || !!thread.waiting;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${detail}`}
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
      <Monogram pseudonym={thread.label} />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{name}</ProText>
        <ProText variant={strong ? 'captionStrong' : 'caption'} color={strong ? 'ink' : 'inkMuted'}>
          {detail}
        </ProText>
      </View>
      {thread.unread ? <Counter value={thread.unread} /> : <Icon name="chevron" />}
    </Pressable>
  );
}
