import { Pressable } from 'react-native';
import { radii, sizes, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/iconPaths';

export interface IconButtonProps {
  icon: IconName;
  /** Obligatoire : seul texte connu du lecteur d'écran. */
  label: string;
  onPress: () => void;
  /** Fond plein, par exemple pour envoyer un message. */
  solid?: boolean;
  disabled?: boolean;
}

export function IconButton({
  icon,
  label,
  onPress,
  solid = false,
  disabled = false,
}: IconButtonProps) {
  const { colors } = useTheme();
  const size = solid ? sizes.button : sizes.touch;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: radii.button,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: solid ? colors.action : 'transparent',
        opacity: disabled ? 0.45 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} color={solid ? colors.onAction : colors.ink} />
    </Pressable>
  );
}
