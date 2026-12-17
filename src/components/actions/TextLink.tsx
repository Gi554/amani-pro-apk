import { Pressable } from 'react-native';
import { sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';

export interface TextLinkProps {
  label: string;
  onPress: () => void;
  align?: 'left' | 'center';
  disabled?: boolean;
}

/** Action secondaire soulignée. */
export function TextLink({ label, onPress, align = 'left', disabled = false }: TextLinkProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.touch,
        paddingVertical: spacing.xs,
        alignSelf: align === 'center' ? 'center' : 'flex-start',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : pressed ? 0.6 : 1,
      })}
    >
      <ProText
        variant="bodyStrong"
        color="action"
        align={align}
        style={{ textDecorationLine: 'underline', textDecorationColor: colors.action }}
      >
        {label}
      </ProText>
    </Pressable>
  );
}
