import { Pressable, View } from 'react-native';
import { Button, DeskPicture, Icon, Loading, Notice, ObjectPage, ProText } from '../../components';
import { radii, sizes, spacing, useTheme } from '../../theme';
import { groupErrorMessage, people, type GroupError } from './groupMessages';
import { sortGroups, type Group, type Groups } from './groupRules';

export interface GroupsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  groups?: Groups;
  refreshing?: boolean;
  error?: GroupError;
  onRefresh: () => void;
  onCreate: () => void;
  onOpen: (id: number) => void;
  onBack: () => void;
}

/** Groupes de parole animés par ce compte. */
export function GroupsScreen({
  groups,
  refreshing = false,
  error,
  onRefresh,
  onCreate,
  onOpen,
  onBack,
}: GroupsScreenProps) {
  const { open, archived } = sortGroups(groups?.rows ?? []);
  return (
    <ObjectPage
      title="Groupes de parole"
      summary="Vos séances à plusieurs"
      object="gathering"
      refreshing={refreshing && !!groups}
      onRefresh={onRefresh}
      onBack={onBack}
    >
      {error ? (
        <Notice
          title={groups ? 'Liste non actualisée' : 'Groupes indisponibles'}
          message={groupErrorMessage(error)}
        />
      ) : null}
      {open.length ? (
        <View style={{ gap: spacing.sm }}>
          {open.map((group) => (
            <GroupCard key={group.id} group={group} onPress={() => onOpen(group.id)} />
          ))}
        </View>
      ) : null}
      {groups && !open.length && !error ? (
        <View style={{ gap: spacing.md }}>
          <DeskPicture scene="gathering" />
          <ProText variant="heading">
            {archived.length ? 'Aucun groupe ouvert' : 'Aucun groupe pour l’instant'}
          </ProText>
          <ProText variant="reading" color="inkMuted">
            Réunissez des personnes que vous suivez autour d’un même sujet.
          </ProText>
        </View>
      ) : null}
      {groups ? (
        <Button label="Créer un groupe" icon="group" disabled={refreshing} onPress={onCreate} />
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos groupes" />
      )}
      {archived.length ? (
        <View style={{ gap: spacing.sm }}>
          <ProText variant="heading">Archives</ProText>
          {archived.map((group) => (
            <GroupCard key={group.id} group={group} onPress={() => onOpen(group.id)} />
          ))}
        </View>
      ) : null}
      {refreshing && !groups ? null : (
        <Button
          variant="outline"
          label={error ? 'Réessayer' : 'Actualiser'}
          loading={refreshing}
          onPress={onRefresh}
        />
      )}
    </ObjectPage>
  );
}

function GroupCard({ group, onPress }: { group: Group; onPress: () => void }) {
  const { colors } = useTheme();
  const live = group.live && !group.archived;
  const tone = live ? 'onAction' : 'ink';
  const details = [
    live ? 'Séance en cours' : '',
    `${people(group.members.length)}, ${group.capacity} places`,
    group.schedule,
  ].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[group.title, ...details].join('. ')}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: live ? colors.action : colors.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <ProText variant="heading" accessibilityRole="text" color={tone}>
          {group.title}
        </ProText>
        {details.map((line, index) => (
          <ProText
            key={line}
            variant={live && !index ? 'bodyStrong' : 'body'}
            color={live ? 'onAction' : 'inkMuted'}
          >
            {line}
          </ProText>
        ))}
      </View>
      <Icon name="chevron" color={colors[tone]} />
    </Pressable>
  );
}
