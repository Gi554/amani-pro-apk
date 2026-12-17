import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/iconPaths';
import { ProText } from '../text/ProText';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `alert` est rouge, plus haut, et réservé aux alertes de détresse. */
  variant?: 'primary' | 'outline' | 'alert';
  icon?: IconName;
  disabled?: boolean;
  /** Bloque l'appui et l'annonce au lecteur d'écran. Le libellé reste affiché. */
  loading?: boolean;
  accessibilityHint?: string;
  /** Place dans la mise en page : marges, `flex`. */
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const look = {
    primary: { background: colors.action, text: 'onAction' },
    outline: { background: 'transparent', text: 'ink' },
    alert: { background: colors.alert, text: 'onAlert' },
  } as const;
  const { background, text } = look[variant];
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: variant === 'alert' ? sizes.alertButton : sizes.button,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: radii.button,
          borderWidth: variant === 'outline' ? borders.control : 0,
          borderColor: colors.control,
          backgroundColor: background,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[text]} />
      ) : icon ? (
        <Icon name={icon} color={colors[text]} />
      ) : null}
      <ProText variant="button" color={text} align="center" style={{ flexShrink: 1 }}>
        {label}
      </ProText>
    </Pressable>
  );
}
