import { Pressable, View } from 'react-native';
import {
  Button,
  DeskPicture,
  Icon,
  Loading,
  MenuRow,
  Notice,
  ObjectPage,
  PageLinks,
  ProText,
  TextLink,
  useNow,
} from '../../components';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { dayName } from '../agenda/agendaRules';
import { clock } from '../day/dayRules';
import { noticeErrorMessage, type NoticeError } from './noticeMessages';
import { byDay, targetOf, targetText, type NoticeItem, type Notices } from './noticeRules';

export interface NoticesScreenProps {
  role: 'PROFESSIONAL' | 'VOLUNTEER';
  /** `undefined` tant que rien n'a été lu. */
  notices?: Notices;
  /** D'autres notifications sont arrivées depuis cette lecture. */
  fresh?: boolean;
  refreshing?: boolean;
  error?: NoticeError;
  onOpenPage: (page: number) => void;
  /** Ouvre la rubrique liée. Ne marque pas la notification comme lue. */
  onOpen: (id: number) => void;
  onMarkRead: (id: number) => void;
  onOpenSettings: () => void;
  onBack: () => void;
}

/** Notifications du compte. Aucun nom et aucun contenu de message n'y figure. */
export function NoticesScreen({
  role,
  notices,
  fresh = false,
  refreshing = false,
  error,
  onOpenPage,
  onOpen,
  onMarkRead,
  onOpenSettings,
  onBack,
}: NoticesScreenProps) {
  const now = useNow();
  const refresh = () => onOpenPage(notices?.page ?? 1);
  const empty = notices && !notices.items.length && !error;
  return (
    <ObjectPage
      title="Notifications"
      summary="Sans nom ni contenu"
      object="notes"
      refreshing={refreshing && !!notices}
      onRefresh={refresh}
      onBack={onBack}
    >
      {error ? (
        <Notice
          title={notices ? undefined : 'Notifications indisponibles'}
          message={noticeErrorMessage(error)}
        />
      ) : null}
      {fresh && notices ? (
        <Button
          icon="bell"
          label="Voir les nouveautés"
          disabled={refreshing}
          onPress={() => onOpenPage(1)}
        />
      ) : null}
      {notices
        ? byDay(notices.items).map(({ day, items }) => (
            <View key={day}>
              <ProText variant="heading">{dayName(day, now)}</ProText>
              {items.map((item) => (
                <NoticeRow
                  key={item.id}
                  item={item}
                  role={role}
                  busy={refreshing}
                  onOpen={() => onOpen(item.id)}
                  onMarkRead={() => onMarkRead(item.id)}
                />
              ))}
            </View>
          ))
        : null}
      {empty ? (
        notices.page === 1 && !notices.more ? (
          <View style={{ gap: spacing.md }}>
            <DeskPicture scene="notes" />
            <ProText variant="heading">Rien de nouveau</ProText>
            <ProText variant="reading" color="inkMuted">
              Les nouveaux messages et les changements de rendez-vous seront signalés ici.
            </ProText>
          </View>
        ) : (
          <ProText variant="reading">Rien sur cette page.</ProText>
        )
      ) : null}
      {notices ? (
        <PageLinks
          page={notices.page}
          next={notices.more}
          busy={refreshing}
          onOpenPage={onOpenPage}
        />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos notifications" />
      )}
      <View>
        <MenuRow
          icon="settings"
          label="Réglages"
          detail="Choisir ce qui vous est signalé"
          disabled={refreshing}
          onPress={onOpenSettings}
        />
      </View>
      {refreshing && !notices ? null : (
        <Button
          variant="outline"
          label={error ? 'Réessayer' : 'Actualiser'}
          loading={refreshing}
          onPress={refresh}
        />
      )}
    </ObjectPage>
  );
}

interface NoticeRowProps {
  item: NoticeItem;
  role: NoticesScreenProps['role'];
  busy: boolean;
  onOpen: () => void;
  onMarkRead: () => void;
}

function NoticeRow({ item, role, busy, onOpen, onMarkRead }: NoticeRowProps) {
  const { colors } = useTheme();
  const target = targetOf(item, role);
  const text = target && targetText[target];
  const state = item.read ? 'Lue' : 'Non lue';
  return (
    <View
      style={{
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
      }}
    >
      <Pressable
        accessible
        accessibilityRole={text ? 'button' : 'text'}
        accessibilityLabel={[item.label, clock(item.time), state, text?.open]
          .filter(Boolean)
          .join('. ')}
        accessibilityState={text ? { disabled: busy } : undefined}
        disabled={busy || !text}
        onPress={onOpen}
        style={({ pressed }) => ({
          minHeight: sizes.row,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: spacing.sm,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Icon name={text?.icon ?? 'bell'} color={item.read ? colors.inkMuted : colors.ink} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <ProText variant={item.read ? 'body' : 'bodyStrong'} style={{ flexShrink: 1 }}>
              {item.label}
            </ProText>
            {item.read ? null : (
              <View
                style={{
                  width: spacing.sm,
                  height: spacing.sm,
                  borderRadius: spacing.sm,
                  borderWidth: 1,
                  borderColor: colors.waitOutline,
                  backgroundColor: colors.wait,
                }}
              />
            )}
          </View>
          <ProText variant="caption" color="inkMuted">
            {item.read ? clock(item.time) : `${clock(item.time)}, non lue`}
          </ProText>
        </View>
        {text ? <Icon name="chevron" /> : null}
      </Pressable>
      {item.read ? null : (
        // Aligné sous le texte : la notification s'ouvre sans être marquée comme lue.
        <View style={{ marginTop: -spacing.xs, paddingLeft: sizes.icon + spacing.md }}>
          <TextLink label="Marquer comme lue" disabled={busy} onPress={onMarkRead} />
        </View>
      )}
    </View>
  );
}
