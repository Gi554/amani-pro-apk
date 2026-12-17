import { Pressable, View } from 'react-native';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/iconPaths';
import { ProText } from '../text/ProText';

export interface MenuRowProps {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  disabled?: boolean;
  /** Point mangue : quelque chose attend. À dire aussi dans `detail`. */
  waiting?: boolean;
}

export function MenuRow({
  icon,
  label,
  detail,
  onPress,
  disabled = false,
  waiting = false,
}: MenuRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
        opacity: disabled ? 0.45 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{label}</ProText>
        {detail ? (
          <ProText variant="caption" color="inkMuted">
            {detail}
          </ProText>
        ) : null}
      </View>
      {waiting ? (
        <View
          style={{
            width: spacing.sm,
            height: spacing.sm,
            borderRadius: spacing.sm,
            borderWidth: 1,
            borderColor: colors.waitOutline,
            backgroundColor: colors.wait,
          }}
        />
      ) : null}
      <Icon name="chevron" />
    </Pressable>
  );
}
