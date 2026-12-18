import { Animated, Easing } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { logoPalette } from '../../theme';
import {
  LOGO_STROKE_WIDTH,
  LOGO_VIEWBOX,
  logoBrush,
  logoDot,
  logoDrop,
  logoStrokes,
  logoWaves,
} from './logoPaths';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);
const soft = Easing.bezier(0.3, 0, 0.1, 1);
/** Cache l'extrémité arrondie du trait avant son départ. */
const HIDDEN = 100;
/** Le trait suit la main, puis les détails et les ondes arrivent. Tout tient dans `LAUNCH_MS`. */
const strokeTimes = [
  [0, 560],
  [430, 720],
  [640, 980],
] as const;
const DETAILS: [number, number] = [920, 1120];
const WAVES: [number, number] = [1040, 1300];

export interface AmaniMarkIntroProps {
  /** Temps de l'ouverture, donné par `useLaunch`. */
  time: Animated.Value;
  width?: number;
}

/** Le logo se dessine d'un trait. Même image finale que `AmaniMark`. Décoratif. */
export function AmaniMarkIntro({ time, width = 54 }: AmaniMarkIntroProps) {
  const { leftInner, leftOuter, rightInner, rightOuter } = logoWaves;
  const fade = (inputRange: [number, number]) =>
    time.interpolate({ inputRange, outputRange: [0, 1], extrapolate: 'clamp' });
  const details = fade(DETAILS);
  return (
    <Svg
      width={width}
      height={(width * LOGO_VIEWBOX.height) / LOGO_VIEWBOX.width}
      viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
      accessible={false}
    >
      <AnimatedG fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={fade(WAVES)}>
        <Path d={leftInner.d} stroke={logoPalette.lilac} strokeWidth={leftInner.width} />
        <Path d={leftOuter.d} stroke={logoPalette.orchid} strokeWidth={leftOuter.width} />
        <Path d={rightInner.d} stroke={logoPalette.sky} strokeWidth={rightInner.width} />
        <Path d={rightOuter.d} stroke={logoPalette.sky} strokeWidth={rightOuter.width} />
      </AnimatedG>
      <AnimatedPath d={logoBrush} fill={logoPalette.white} opacity={details} />
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        {logoStrokes.map(({ d, length }, index) => (
          <AnimatedPath
            key={d}
            d={d}
            stroke={logoPalette.rose}
            strokeWidth={LOGO_STROKE_WIDTH}
            strokeDasharray={[length, length + 2 * HIDDEN]}
            strokeDashoffset={time.interpolate({
              inputRange: [...(strokeTimes[index] ?? [0, 1])],
              outputRange: [length + HIDDEN, 0],
              easing: soft,
              extrapolate: 'clamp',
            })}
          />
        ))}
      </G>
      <AnimatedG opacity={details}>
        <Path d={logoDrop} fill={logoPalette.roseDrop} />
        <Ellipse {...logoDot} fill={logoPalette.roseDot} />
      </AnimatedG>
    </Svg>
  );
}
