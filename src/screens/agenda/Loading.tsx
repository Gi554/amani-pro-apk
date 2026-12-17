import { ActivityIndicator, View } from 'react-native';
import { ProText } from '../../components';
import { sizes, spacing, useTheme } from '../../theme';

export function Loading({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={{ minHeight: sizes.button, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <ActivityIndicator color={colors.action} />
      <ProText variant="reading" style={{ flex: 1 }}>
        {label}
      </ProText>
    </View>
  );
}
