import { Children } from 'react';
import { Text, type TextProps } from 'react-native';
import {
  localTextStyle,
  tabularFigures,
  typography,
  useTheme,
  type ThemeColors,
  type TypographyVariant,
} from '../../theme';
import { frenchSpacing } from './frenchSpacing';

const headings: ReadonlySet<TypographyVariant> = new Set(['title', 'heading', 'alert']);

export interface ProTextProps extends TextProps {
  variant?: TypographyVariant;
  /** Nom d'une couleur du thème, jamais un code. */
  color?: keyof ThemeColors;
  align?: 'left' | 'center' | 'right';
}

/**
 * Tous les textes de l'application passent par ici. Les titres sont annoncés comme tels par
 * TalkBack, les chiffres sont alignés et les espaces insécables du français sont posées.
 */
export function ProText({
  variant = 'body',
  color = 'ink',
  align = 'left',
  style,
  children,
  ...rest
}: ProTextProps) {
  const { colors } = useTheme();
  const large = headings.has(variant) || variant === 'figure';
  const plain = Children.toArray(children).filter((child) => typeof child === 'string').join('');
  return (
    <Text
      accessibilityRole={headings.has(variant) ? 'header' : undefined}
      maxFontSizeMultiplier={large ? 1.4 : 2}
      {...rest}
      style={[
        typography[variant],
        tabularFigures,
        localTextStyle(plain, variant),
        { color: colors[color], textAlign: align },
        style,
      ]}
    >
      {Children.map(children, (child) =>
        typeof child === 'string' ? frenchSpacing(child) : child,
      )}
    </Text>
  );
}
