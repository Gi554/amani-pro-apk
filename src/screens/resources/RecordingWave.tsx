import { Animated, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useCycle } from '../../components/motion/useCycle';
import { borders, useTheme } from '../../theme';

const PERIOD = 48;
const HEIGHT = 36;
const VISIBLE = 4;
const WAVES = Array.from({ length: VISIBLE + 1 }, (_, index) => index * PERIOD);
/** D'un sommet au suivant : chaque période finit comme elle commence, sans raccord visible. */
const path = WAVES.map(
  (x, index) =>
    `${index ? '' : 'M0 5'}C${x + 12} 5 ${x + 12} 31 ${x + 24} 31S${x + 36} 5 ${x + PERIOD} 5`,
).join('');

/**
 * Le fil défile tant que le micro est ouvert. Il ne mesure pas la voix : l'enregistreur ne
 * donne pas le volume, et l'écran ne doit pas le laisser croire.
 */
export function RecordingWave({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const cycle = useCycle(2400, active);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{
        alignSelf: 'center',
        width: PERIOD * VISIBLE,
        maxWidth: '100%',
        height: HEIGHT,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={{
          width: PERIOD * WAVES.length,
          height: HEIGHT,
          transform: [
            { translateX: cycle.interpolate({ inputRange: [0, 1], outputRange: [0, -PERIOD] }) },
          ],
        }}
      >
        <Svg
          width={PERIOD * WAVES.length}
          height={HEIGHT}
          viewBox={`0 0 ${PERIOD * WAVES.length} ${HEIGHT}`}
          accessible={false}
        >
          <Path d={path} fill="none" stroke={colors.ink} strokeWidth={borders.thread} />
        </Svg>
      </Animated.View>
    </View>
  );
}
