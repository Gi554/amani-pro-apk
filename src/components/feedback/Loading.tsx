import { ActivityIndicator, View } from 'react-native';
import { sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';

/** Première lecture d'une page : dit ce qui est attendu. */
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
