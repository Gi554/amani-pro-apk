import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon, ProText, type IconName } from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { clock, describeEntry, isOngoing, isRequest, onThread, type DayEntry } from './dayRules';

const WAVE = { width: 32, height: 60 };
/** L'onde du logo : elle marque la séance en cours ou la prochaine. */
const WAVE_PATH = 'M16 0C16 10 4 8 4 18S28 22 28 32S4 34 4 44S16 50 16 60';

const modeIcons = new Map<string, IconName>([
  ['Vidéo', 'video'],
  ['Audio', 'phone'],
  ['Messages', 'talk'],
]);
export const modeIcon = (mode: string): IconName | undefined => modeIcons.get(mode);

export interface DayThreadProps {
  entries: readonly DayEntry[];
  /** Séance en cours ou prochaine. */
  currentId?: number;
  now: number;
  onOpenEntry: (id: number) => void;
}

export function DayThread({ entries, currentId, now, onOpenEntry }: DayThreadProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const thread = onThread(entries);
  const current = thread.findIndex(({ id }) => id === currentId);
  const timeWidth = 66 * Math.min(1.4, Math.max(1, fontScale));
  return (
    <View>
      {thread.map((entry, index) => {
        const here = index === current;
        const past = current < 0 ? entry.start < now : index < current;
        const request = isRequest(entry);
        const status = isOngoing(entry) ? 'en cours' : past && !request ? 'heure passée' : undefined;
        const description = describeEntry(entry);
        const main = entry.label ?? description;
        // Sans pseudonyme, le moyen de contact passe en premier : l'état le suit sur la ligne.
        const detail = [entry.label ? description : 'Rendez-vous', status].filter(Boolean).join(', ');
        // Grand texte : la place va aux mots, qui disent déjà « Vidéo » ou « Audio ».
        const icon = fontScale > 1.3 ? undefined : modeIcon(entry.mode);
        const before = past || here ? colors.action : colors.line;
        const after = past ? colors.action : colors.line;
        return (
          <Pressable
            key={entry.id}
            accessibilityRole="button"
            accessibilityLabel={[clock(entry.start), main, detail, request ? 'À confirmer' : undefined]
              .filter(Boolean)
              .join('. ')}
            onPress={() => onOpenEntry(entry.id)}
            style={({ pressed }) => ({
              minHeight: sizes.row,
              flexDirection: 'row',
              alignItems: 'stretch',
              gap: spacing.xs,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View style={{ width: timeWidth, justifyContent: 'center' }}>
              <ProText
                variant={here ? 'bodyStrong' : 'body'}
                color={here ? 'action' : past ? 'inkMuted' : 'ink'}
                maxFontSizeMultiplier={1.4}
              >
                {clock(entry.start)}
              </ProText>
            </View>
            <View style={{ width: WAVE.width, alignItems: 'center' }}>
              <View style={{ flex: 1, width: borders.thread, backgroundColor: before }} />
              {here ? (
                <Svg {...WAVE} viewBox={`0 0 ${WAVE.width} ${WAVE.height}`} accessible={false}>
                  <Path
                    d={WAVE_PATH}
                    fill="none"
                    stroke={colors.action}
                    strokeWidth={borders.thread}
                  />
                </Svg>
              ) : null}
              <View style={{ flex: 1, width: borders.thread, backgroundColor: after }} />
            </View>
            <View style={{ flex: 1, justifyContent: 'center', paddingVertical: spacing.sm }}>
              <ProText variant="bodyStrong" color={past ? 'inkMuted' : 'ink'}>
                {main}
              </ProText>
              <ProText variant="caption" color="inkMuted">
                {detail}
              </ProText>
              {request ? (
                <View
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: spacing.xxs,
                    paddingHorizontal: spacing.xs,
                    borderRadius: radii.small,
                    backgroundColor: colors.wait,
                  }}
                >
                  <ProText variant="captionStrong" color="onWait">
                    À confirmer
                  </ProText>
                </View>
              ) : null}
            </View>
            {icon ? (
              <View style={{ justifyContent: 'center' }}>
                <Icon name={icon} color={here ? colors.action : past ? colors.inkMuted : colors.ink} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
