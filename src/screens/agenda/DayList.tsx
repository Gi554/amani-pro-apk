import { Pressable, useWindowDimensions, View } from 'react-native';
import { Icon, ProText, type IconName } from '../../components';
import { borders, radii, sizes, spacing, useTheme, type ThemeColors } from '../../theme';
import {
  byDay,
  dayName,
  lookOf,
  lower,
  shortDay,
  startOfDay,
  statusLabel,
  timeText,
  type AgendaEntry,
  type Look,
} from './agendaRules';

const icons = new Map<string, IconName>([
  ['Vidéo', 'video'],
  ['Audio', 'phone'],
  ['Messages', 'talk'],
]);

const looks: Record<Look, { background: keyof ThemeColors; text: keyof ThemeColors }> = {
  wait: { background: 'wait', text: 'onWait' },
  live: { background: 'action', text: 'onAction' },
  set: { background: 'tint', text: 'onTint' },
  free: { background: 'paper', text: 'ink' },
  closed: { background: 'surface', text: 'inkMuted' },
};

export interface DayListProps {
  entries: readonly AgendaEntry[];
  now: number;
  /** Sans action, une entrée se lit mais ne s'ouvre pas. */
  onOpen: (entry: AgendaEntry) => (() => void) | undefined;
}

/** Les entrées d'une page, jour par jour. Aucun jour n'est dit vide : la page peut être incomplète. */
export function DayList({ entries, now, onOpen }: DayListProps) {
  return (
    <View style={{ gap: spacing.lg }}>
      {byDay(entries).map(({ day, entries: list }) => (
        <View key={day ?? 'unknown'} style={{ gap: spacing.sm }}>
          <DayTitle day={day} now={now} />
          <View style={{ gap: spacing.xs }}>
            {list.map((entry) => (
              <EntryBlock key={entry.id} entry={entry} now={now} onPress={onOpen(entry)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function DayTitle({ day, now }: { day: number | null; now: number }) {
  const { colors } = useTheme();
  if (day === null) return <ProText variant="heading">Date à préciser</ProText>;
  const today = day === startOfDay(now);
  const { number, month } = shortDay(day);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${dayName(day, now)}, ${number} ${month}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <View
        style={{
          minWidth: sizes.monogram,
          alignItems: 'center',
          paddingVertical: spacing.xxs,
          paddingHorizontal: spacing.xs,
          borderRadius: radii.button,
          backgroundColor: today ? colors.action : colors.surface,
        }}
      >
        <ProText variant="heading" accessibilityRole="text" color={today ? 'onAction' : 'ink'}>
          {number}
        </ProText>
        <ProText variant="tab" color={today ? 'onAction' : 'ink'} maxFontSizeMultiplier={1.4}>
          {month}
        </ProText>
      </View>
      <ProText variant="heading" accessibilityRole="text" style={{ flex: 1 }}>
        {dayName(day, now)}
      </ProText>
    </View>
  );
}

interface EntryBlockProps {
  entry: AgendaEntry;
  now: number;
  onPress?: () => void;
}

function EntryBlock({ entry, now, onPress }: EntryBlockProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const look = lookOf(entry, now);
  const { background, text } = looks[look];
  const from = entry.start === null ? undefined : timeText(entry.start);
  const hours = from && entry.end !== null ? `${from} à ${timeText(entry.end)}` : from;
  const passed = entry.code === 'AVAILABLE' && look === 'closed';
  const status = passed ? 'Heure passée' : statusLabel(entry.code);
  const who = [entry.label, entry.mode].filter(Boolean).join(', ');
  const details = who ? `${who}, ${lower(status)}` : status;
  // Grand texte : la place va aux mots, qui disent déjà le moyen de contact.
  const icon = fontScale > 1.3 ? undefined : icons.get(entry.mode);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[hours, details].filter(Boolean).join('. ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: radii.button,
        borderWidth: borders.control,
        borderStyle: look === 'free' ? 'dashed' : 'solid',
        borderColor: look === 'free' ? colors.control : colors[background],
        backgroundColor: colors[background],
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1 }}>
        {hours ? (
          <ProText variant="button" color={text}>
            {hours}
          </ProText>
        ) : null}
        <ProText color={text}>{details}</ProText>
      </View>
      {icon ? <Icon name={icon} color={colors[text]} /> : null}
      {onPress ? <Icon name="chevron" color={colors[text]} /> : null}
    </Pressable>
  );
}
