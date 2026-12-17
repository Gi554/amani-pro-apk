import { Pressable, ScrollView, View } from 'react-native';
import { ProText } from '../../components';
import { borders, radii, spacing, useTheme } from '../../theme';
import { addDays, dayName, fullDate, shortDay, startOfDay } from './agendaRules';

const DAYS_AHEAD = 60;

export interface DayPickerProps {
  /** Minuit du jour choisi. */
  value: number;
  now: number;
  /** Ce que le jour choisi représente. */
  label?: string;
  onChange: (day: number) => void;
  disabled?: boolean;
}

/** Les soixante prochains jours, à faire défiler. Le jour choisi reste écrit en toutes lettres. */
export function DayPicker({
  value,
  now,
  label = 'Jour',
  onChange,
  disabled = false,
}: DayPickerProps) {
  const { colors } = useTheme();
  const today = startOfDay(now);
  const days = Array.from({ length: DAYS_AHEAD }, (_, index) => addDays(today, index));
  // Un créneau à modifier peut être plus lointain.
  if (!days.includes(value) && value > today) days.push(value);
  return (
    <View style={{ gap: spacing.xs }}>
      <ProText variant="bodyStrong">{label}</ProText>
      <ProText color="inkMuted">{fullDate(value, now)}</ProText>
      <ScrollView
        horizontal
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginHorizontal: -spacing.gutter }}
        contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.gutter }}
      >
        {days.map((day) => {
          const selected = day === value;
          const color = selected ? 'onAction' : 'ink';
          const { name, number, month } = shortDay(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="radio"
              accessibilityLabel={`${dayName(day, now)}, ${number} ${month}`}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(day)}
              style={({ pressed }) => ({
                minWidth: 64,
                alignItems: 'center',
                padding: spacing.xs,
                borderRadius: radii.button,
                borderWidth: borders.control,
                borderColor: selected ? colors.action : colors.control,
                backgroundColor: selected ? colors.action : 'transparent',
                opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
              })}
            >
              <ProText variant="tab" color={color} maxFontSizeMultiplier={1.6}>
                {name}
              </ProText>
              <ProText variant="heading" accessibilityRole="text" color={color}>
                {number}
              </ProText>
              <ProText variant="tab" color={color} maxFontSizeMultiplier={1.6}>
                {month}
              </ProText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
