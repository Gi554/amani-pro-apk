import { ActivityIndicator, Pressable, View } from 'react-native';
import { Icon, ProText } from '../../components';
import { borders, radii, spacing, useTheme } from '../../theme';
import type { Device } from './roomRules';

export interface DeviceToggleProps {
  device: Device;
  on: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

const look = {
  audio: { name: 'Micro', on: 'Micro ouvert', off: 'Micro coupé', icon: 'mic', iconOff: 'micOff' },
  video: {
    name: 'Caméra',
    on: 'Caméra ouverte',
    off: 'Caméra coupée',
    icon: 'video',
    iconOff: 'videoOff',
  },
} as const;

/** L'état se lit à l'icône barrée et au texte, pas seulement à la couleur. */
export function DeviceToggle({
  device,
  on,
  busy = false,
  disabled = false,
  onPress,
}: DeviceToggleProps) {
  const { colors } = useTheme();
  const { name, icon, iconOff, ...text } = look[device];
  const ink = on ? colors.onAction : colors.ink;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={name}
      accessibilityState={{ checked: on, busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        gap: spacing.xs,
        minWidth: 104,
        flexShrink: 1,
        opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 64,
          height: 64,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.page,
          borderWidth: borders.control,
          borderColor: on ? colors.action : colors.control,
          backgroundColor: on ? colors.action : 'transparent',
        }}
      >
        {busy ? (
          <ActivityIndicator color={ink} />
        ) : (
          <Icon name={on ? icon : iconOff} size={28} color={ink} />
        )}
      </View>
      <ProText variant="captionStrong" align="center">
        {on ? text.on : text.off}
      </ProText>
    </Pressable>
  );
}
