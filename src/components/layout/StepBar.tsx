import { View } from 'react-native';
import { spacing, useTheme } from '../../theme';

export interface StepBarProps {
  /** Étape en cours, à partir de 1. */
  current: number;
  total: number;
}

export function StepBar({ current, total }: StepBarProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Étape ${current} sur ${total}`}
      style={{ flexDirection: 'row', gap: spacing.xs }}
    >
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={{
            flex: 1,
            height: 5,
            borderRadius: 3,
            backgroundColor: index < current ? colors.action : colors.line,
          }}
        />
      ))}
    </View>
  );
}
