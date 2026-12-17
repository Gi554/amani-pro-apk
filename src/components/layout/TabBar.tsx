import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { Counter } from '../feedback/Counter';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/iconPaths';
import { ProText } from '../text/ProText';

export type WorkspaceTab = 'day' | 'agenda' | 'people' | 'messages' | 'space';

export interface TabBarProps {
  current: WorkspaceTab;
  /** Un référent accompagne des « Personnes », un professionnel des « Patients ». */
  role: 'PROFESSIONAL' | 'VOLUNTEER';
  /** Éléments en attente par onglet. Zéro ou absent : pas de compteur. */
  waiting?: Partial<Record<WorkspaceTab, number>>;
  onSelect: (tab: WorkspaceTab) => void;
}

const tabs: readonly { tab: WorkspaceTab; icon: IconName; label: string }[] = [
  { tab: 'day', icon: 'today', label: 'Journée' },
  { tab: 'agenda', icon: 'calendar', label: 'Agenda' },
  { tab: 'people', icon: 'group', label: 'Patients' },
  { tab: 'messages', icon: 'talk', label: 'Messages' },
  { tab: 'space', icon: 'person', label: 'Espace' },
];

export function TabBar({ current, role, waiting = {}, onSelect }: TabBarProps) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        paddingBottom: bottom,
        borderTopWidth: borders.line,
        borderTopColor: colors.line,
        backgroundColor: colors.paper,
      }}
    >
      {tabs.map(({ tab, icon, label }) => {
        const selected = tab === current;
        const text = tab === 'people' && role === 'VOLUNTEER' ? 'Personnes' : label;
        const count = waiting[tab] ?? 0;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityLabel={count ? `${text}, ${count} en attente` : text}
            accessibilityState={{ selected }}
            onPress={() => onSelect(tab)}
            style={({ pressed }) => ({
              // Largeur selon le libellé : « Personnes » et « Messages » ne se touchent pas.
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: 'auto',
              minHeight: sizes.tabBar,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xxs,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View
              style={{
                position: 'absolute',
                top: -borders.line,
                width: 36,
                height: borders.thread,
                borderBottomLeftRadius: 3,
                borderBottomRightRadius: 3,
                backgroundColor: selected ? colors.action : 'transparent',
              }}
            />
            <View>
              <Icon name={icon} color={selected ? colors.action : colors.ink} />
              {count ? (
                <View style={{ position: 'absolute', top: -12, left: 18 }}>
                  <Counter value={count} />
                </View>
              ) : null}
            </View>
            <ProText
              variant="tab"
              color={selected ? 'action' : 'ink'}
              align="center"
              numberOfLines={1}
              // Cinq libellés sur une ligne : au-delà, TalkBack et l'icône prennent le relais.
              maxFontSizeMultiplier={1.1}
            >
              {text}
            </ProText>
          </Pressable>
        );
      })}
    </View>
  );
}
