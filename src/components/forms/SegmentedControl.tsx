import { Pressable, View } from 'react-native';
import { radii, sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';

export interface SegmentedControlProps<Value extends string> {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
}

/** Deux ou trois vues d'une même page. */
export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: SegmentedControlProps<Value>) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xxs,
        padding: spacing.xxs,
        borderRadius: radii.button,
        backgroundColor: colors.surface,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            style={({ pressed }) => ({
              flexGrow: 1,
              minHeight: sizes.touch,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: spacing.sm,
              borderRadius: radii.small + 2,
              backgroundColor: selected ? colors.action : 'transparent',
              opacity: disabled ? 0.5 : pressed ? 0.6 : 1,
            })}
          >
            <ProText variant="bodyStrong" color={selected ? 'onAction' : 'ink'} align="center">
              {option.label}
            </ProText>
          </Pressable>
        );
      })}
    </View>
  );
}
