import { View } from 'react-native';
import { radii, spacing, useTheme } from '../../theme';
import { TextLink } from '../actions/TextLink';
import { Icon } from '../icons/Icon';
import type { IconName } from '../icons/iconPaths';
import { ProText } from '../text/ProText';

export interface NoticeProps {
  message: string;
  title?: string;
  icon?: IconName;
  /** Par exemple « Réessayer » après une coupure du réseau. */
  action?: { label: string; onPress: () => void; disabled?: boolean };
}

/** Information ou erreur dans la page. Pas de rouge : il est réservé aux alertes de détresse. */
export function Notice({ message, title, icon = 'alert', action }: NoticeProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.field,
        backgroundColor: colors.surface,
      }}
    >
      <Icon name={icon} />
      <View style={{ flex: 1 }}>
        {title ? <ProText variant="bodyStrong">{title}</ProText> : null}
        <ProText>{message}</ProText>
        {action ? <TextLink {...action} /> : null}
      </View>
    </View>
  );
}
