import { View } from 'react-native';
import { ProText } from '../../components';
import { borders, radii, spacing, useTheme } from '../../theme';
import { statusText } from './resourceMessages';
import type { ResourceStatus } from './resourceRules';

/** Publiée : pleine. Brouillon et archive : au trait. */
export function StatusTag({ status }: { status: ResourceStatus }) {
  const { colors } = useTheme();
  const solid = status === 'published';
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: radii.small,
        borderWidth: borders.control,
        borderColor: solid ? colors.tint : colors.control,
        backgroundColor: solid ? colors.tint : 'transparent',
      }}
    >
      <ProText variant="captionStrong" color={solid ? 'onTint' : 'ink'}>
        {statusText[status].label}
      </ProText>
    </View>
  );
}
