import Svg, { Path } from 'react-native-svg';
import { borders, useTheme } from '../../theme';

const SHAPE = 'M4 18C14 18 14 5 25 5s11 26 23 26S60 5 71 5s11 26 23 26 11-13 22-13';

/** Le fil d'Amani Pro. Décoratif. */
export function Wave({ width }: { width: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={width} height={width * 0.3} viewBox="0 0 120 36" accessible={false}>
      <Path
        d={SHAPE}
        fill="none"
        stroke={colors.ink}
        strokeWidth={borders.thread}
        strokeLinecap="round"
      />
    </Svg>
  );
}
