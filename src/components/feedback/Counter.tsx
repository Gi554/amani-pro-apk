import { View } from 'react-native';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { ProText } from '../text/ProText';

export interface CounterProps {
  value: number;
  /** Il y en a d'autres, que la page reçue ne montre pas. */
  more?: boolean;
}

/** Ce qui attend une réponse. Dessin seul : l'élément qui le contient annonce le nombre. */
export function Counter({ value, more = false }: CounterProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        minWidth: sizes.badge,
        minHeight: sizes.badge,
        paddingHorizontal: spacing.xxs,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: borders.control,
        borderColor: colors.waitOutline,
        borderRadius: radii.small,
        backgroundColor: colors.wait,
      }}
    >
      <ProText variant="tab" color="onWait" maxFontSizeMultiplier={1.2}>
        {value > 99 ? '99+' : `${value}${more ? '+' : ''}`}
      </ProText>
    </View>
  );
}
