import { useLayoutEffect, useState, type ComponentRef, type Ref } from 'react';
import { AppState, TextInput, View, type TextInputProps } from 'react-native';
import { borders, radii, sizes, spacing, typography, useTheme } from '../../theme';
import { IconButton } from '../actions/IconButton';
import { FieldFrame } from './FieldFrame';
import { hideOnInterruption } from './hideOnInterruption';

export interface TextFieldProps
  extends Omit<TextInputProps, 'style' | 'secureTextEntry' | 'placeholderTextColor' | 'editable'> {
  label: string;
  hint?: string;
  error?: string;
  /** Masque la saisie et ajoute un bouton pour l'afficher. */
  password?: boolean;
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function TextField({
  label,
  hint,
  error,
  password = false,
  disabled = false,
  multiline = false,
  onFocus,
  onBlur,
  ref,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    if (password && visible) return hideOnInterruption(AppState, () => setVisible(false));
  }, [password, visible]);
  const strong = focused || !!error;
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: sizes.field,
          // Le contenu ne bouge pas quand le contour s'épaissit.
          padding: strong ? 0 : borders.focus - borders.control,
          borderWidth: strong ? borders.focus : borders.control,
          borderColor: focused ? colors.action : error ? colors.ink : colors.control,
          borderRadius: radii.field,
          backgroundColor: colors.paper,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <TextInput
          {...rest}
          ref={ref}
          multiline={multiline}
          editable={!disabled}
          secureTextEntry={password && !visible}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          accessibilityState={{ disabled }}
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.action}
          maxFontSizeMultiplier={2}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={{
            flex: 1,
            color: colors.ink,
            fontFamily: typography.body.fontFamily,
            fontSize: typography.body.fontSize,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            minHeight: multiline ? 112 : undefined,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
        />
        {password ? (
          <IconButton
            icon={visible ? 'eyeOff' : 'eye'}
            label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onPress={() => setVisible((value) => !value)}
            disabled={disabled}
          />
        ) : null}
      </View>
    </FieldFrame>
  );
}
