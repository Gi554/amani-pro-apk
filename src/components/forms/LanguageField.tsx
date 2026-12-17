import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';
import { FieldFrame } from './FieldFrame';
import { hasLanguage, languageName, languageOptions, toggleLanguage } from './languages';

export interface LanguageFieldProps {
  label: string;
  hint?: string;
  value: readonly string[];
  onChange: (value: string[]) => void;
  error?: string;
  disabled?: boolean;
}

/** Une ou plusieurs langues, à cocher dans la liste d'Amani. Rien ne s'écrit à la main. */
export function LanguageField({
  label,
  hint,
  value,
  onChange,
  error,
  disabled = false,
}: LanguageFieldProps) {
  const { colors } = useTheme();
  // Une langue hors liste reste affichée après avoir été décochée, pour pouvoir revenir en arrière.
  const [initial] = useState(value);
  const options = languageOptions([...initial, ...value]);
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      <View
        accessibilityLabel={label}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {options.map((option) => {
          const selected = hasLanguage(value, option);
          const name = languageName(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="checkbox"
              accessibilityLabel={`${label} : ${name}`}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(toggleLanguage(value, option))}
              style={({ pressed }) => ({
                minHeight: sizes.touch,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                paddingVertical: spacing.xs,
                paddingHorizontal: spacing.md,
                borderRadius: radii.field,
                borderWidth: borders.control,
                borderColor: selected ? colors.action : error ? colors.ink : colors.control,
                backgroundColor: selected ? colors.action : 'transparent',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              {selected ? <Icon name="check" color={colors.onAction} /> : null}
              <ProText variant="bodyStrong" color={selected ? 'onAction' : 'ink'}>
                {name}
              </ProText>
            </Pressable>
          );
        })}
      </View>
    </FieldFrame>
  );
}
