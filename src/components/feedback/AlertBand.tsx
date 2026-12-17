import { Pressable, View } from 'react-native';
import { radii, sizes, spacing, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';

export interface AlertBandProps {
  title: string;
  /** Pseudonyme et ancienneté. Jamais de nom ni de message. */
  detail?: string;
  actionLabel: string;
  onPress: () => void;
}

/** Alerte de détresse. Seul usage du rouge avec le bouton `alert`. */
export function AlertBand({ title, detail, actionLabel, onPress }: AlertBandProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="assertive"
      style={{
        gap: spacing.sm,
        paddingHorizontal: spacing.gutter,
        paddingVertical: spacing.md,
        backgroundColor: colors.alert,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="alert" size={30} color={colors.onAlert} />
        <View style={{ flex: 1 }}>
          <ProText variant="bodyStrong" color="onAlert">
            {title}
          </ProText>
          {detail ? <ProText color="onAlert">{detail}</ProText> : null}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[actionLabel, title, detail].filter(Boolean).join('. ')}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: sizes.button,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderRadius: radii.button,
          backgroundColor: colors.onAlert,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <ProText variant="button" color="alert" align="center">
          {actionLabel}
        </ProText>
      </Pressable>
    </View>
  );
}
