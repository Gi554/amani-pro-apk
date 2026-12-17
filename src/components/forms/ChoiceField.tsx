import { Pressable, View } from 'react-native';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';
import { FieldFrame } from './FieldFrame';
import { RadioMark } from './RadioMark';

export interface ChoiceFieldProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string }[];
  /** Vide tant que rien n'est choisi. */
  value: Value | '';
  onChange: (value: Value) => void;
  error?: string;
  disabled?: boolean;
}

/** Un seul choix parmi quelques réponses courtes. */
export function ChoiceField<Value extends string>({
  label,
  options,
  value,
  onChange,
  error,
  disabled = false,
}: ChoiceFieldProps<Value>) {
  const { colors } = useTheme();
  return (
    <FieldFrame label={label} error={error}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ gap: spacing.xs, opacity: disabled ? 0.5 : 1 }}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={`${label} : ${option.label}`}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => ({
                minHeight: sizes.field,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                paddingVertical: spacing.xs,
                paddingHorizontal: spacing.md,
                borderRadius: radii.field,
                borderWidth: borders.control,
                borderColor: selected ? colors.action : error ? colors.ink : colors.control,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <ProText style={{ flex: 1 }}>{option.label}</ProText>
              <RadioMark selected={selected} />
            </Pressable>
          );
        })}
      </View>
    </FieldFrame>
  );
}
