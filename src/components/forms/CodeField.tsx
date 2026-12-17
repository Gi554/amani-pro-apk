import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { borders, radii, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';
import { cleanCode } from './cleanCode';
import { FieldFrame } from './FieldFrame';

export interface CodeFieldProps {
  label: string;
  /** Chiffres déjà saisis. */
  value: string;
  /** Ne reçoit que des chiffres, `length` au plus. */
  onChange: (code: string) => void;
  /** Appelé quand le dernier chiffre est saisi. */
  onComplete?: (code: string) => void;
  length?: number;
  hint?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * Code reçu par e-mail. Les cases ne sont qu'un dessin : un seul champ, invisible, les recouvre.
 * TalkBack n'annonce donc qu'une saisie, et un code collé se répartit tout seul.
 */
export function CodeField({
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  hint,
  error,
  disabled = false,
  autoFocus = false,
  ref,
}: CodeFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const digits = cleanCode(value, length);
  const next = Math.min(digits.length, length - 1);
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      <View style={{ opacity: disabled ? 0.5 : 1 }}>
        <View
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: spacing.xs }}
        >
          {Array.from({ length }, (_, index) => {
            const current = focused && index === next;
            return (
              <View
                key={index}
                style={{
                  flex: 1,
                  minHeight: 60,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: current ? borders.focus : borders.control,
                  borderColor: current ? colors.action : error ? colors.ink : colors.control,
                  borderRadius: radii.field,
                  backgroundColor: colors.paper,
                }}
              >
                <ProText variant="title" accessibilityRole="none" maxFontSizeMultiplier={1.2}>
                  {digits[index] ?? ''}
                </ProText>
              </View>
            );
          })}
        </View>
        <TextInput
          ref={ref}
          value={digits}
          onChangeText={(text) => {
            const code = cleanCode(text, length);
            if (code === digits) return;
            onChange(code);
            if (code.length === length) onComplete?.(code);
          }}
          editable={!disabled}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          importantForAutofill="no"
          autoComplete="off"
          caretHidden
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          accessibilityState={{ disabled }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[StyleSheet.absoluteFill, { color: 'transparent', backgroundColor: 'transparent' }]}
        />
      </View>
    </FieldFrame>
  );
}
