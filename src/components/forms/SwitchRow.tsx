import { Pressable, View } from 'react-native';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';

export interface SwitchRowProps {
  label: string;
  detail?: string;
  value: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

const KNOB = 22;

/** Un réglage qui s'applique tout de suite. Toute la ligne répond à l'appui. */
export function SwitchRow({ label, detail, value, onToggle, disabled = false }: SwitchRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{label}</ProText>
        {detail ? <ProText color="inkMuted">{detail}</ProText> : null}
      </View>
      {/* Le rond change de côté et de taille : l'état ne tient pas qu'à la couleur. */}
      <View
        style={{
          width: 56,
          height: 32,
          justifyContent: 'center',
          alignItems: value ? 'flex-end' : 'flex-start',
          paddingHorizontal: value ? 3 : 5,
          borderRadius: 16,
          borderWidth: borders.control,
          borderColor: value ? colors.action : colors.control,
          backgroundColor: value ? colors.action : 'transparent',
        }}
      >
        <View
          style={{
            width: value ? KNOB : KNOB - 6,
            height: value ? KNOB : KNOB - 6,
            borderRadius: KNOB,
            backgroundColor: value ? colors.onAction : colors.control,
          }}
        />
      </View>
    </Pressable>
  );
}
