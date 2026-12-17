import { useWindowDimensions, View } from 'react-native';
import { ProText } from '../../components';
import { spacing, type ThemeColors } from '../../theme';
import { amount, unit } from './financeRules';

interface MoneyProps {
  value: string;
  currency: string;
  /** Très grand tant que le montant est court. */
  hero?: boolean;
  color?: keyof ThemeColors;
}

/** Grand montant. La monnaie passe à la ligne plutôt que de sortir de la page. */
export function Money({ value, currency, hero = false, color = 'ink' }: MoneyProps) {
  const { fontScale } = useWindowDimensions();
  const text = amount(value, currency);
  const number = text.slice(0, text.length - unit(currency).length - 1);
  const variant = fontScale > 1.3 ? 'title' : hero && value.length <= 6 ? 'figure' : 'alert';
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: spacing.xs,
      }}
    >
      <ProText variant={variant} accessibilityRole="text" color={color}>
        {number}
      </ProText>
      <ProText variant="heading" accessibilityRole="text" color={color}>
        {unit(currency)}
      </ProText>
    </View>
  );
}
