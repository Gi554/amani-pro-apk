import { ActivityIndicator, Pressable } from 'react-native';
import { Icon, type IconName } from '../../components';
import { radii, sizes, useTheme } from '../../theme';

export interface RoundActionProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Posé sur une bulle de couleur. */
  inverted?: boolean;
  busy?: boolean;
  disabled?: boolean;
}

export function RoundAction({
  icon,
  label,
  onPress,
  inverted = false,
  busy = false,
  disabled = false,
}: RoundActionProps) {
  const { colors } = useTheme();
  const ink = inverted ? colors.action : colors.onAction;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => ({
        width: sizes.touch,
        height: sizes.touch,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.button,
        backgroundColor: inverted ? colors.onAction : colors.action,
        opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
      })}
    >
      {busy ? <ActivityIndicator color={ink} /> : <Icon name={icon} color={ink} />}
    </Pressable>
  );
}
