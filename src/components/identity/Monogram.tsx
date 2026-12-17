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
        borderRadius: radii.button,
        backgroundColor: colors.tint,
      }}
    >
      {text ? (
        <ProText variant="bodyStrong" color="onTint" maxFontSizeMultiplier={1.1}>
          {text}
        </ProText>
      ) : (
        <Icon name="person" color={colors.onTint} />
      )}
    </View>
  );
}
