import { View } from 'react-native';
import { radii, sizes, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';
import { initials } from './initials';

export interface MonogramProps {
  /** Pseudonyme choisi par la personne. Absent, la vignette reste neutre. */
  pseudonym?: string;
  size?: number;
}

/** À partir de cette taille, les initiales grandissent : appels. */
const LARGE = 96;

/** Pas de photo ni de visage : la personne suivie reste discrète. */
export function Monogram({ pseudonym, size = sizes.monogram }: MonogramProps) {
  const { colors } = useTheme();
  const text = pseudonym ? initials(pseudonym) : '';
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: size >= LARGE ? radii.page : radii.button,
        backgroundColor: colors.tint,
      }}
    >
      {text ? (
        <ProText
          variant={size >= LARGE ? 'alert' : 'bodyStrong'}
          color="onTint"
          maxFontSizeMultiplier={1.1}
        >
          {text}
        </ProText>
      ) : (
        <Icon name="person" size={size >= LARGE ? 48 : sizes.icon} color={colors.onTint} />
      )}
    </View>
  );
}
