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

export interface AmaniMarkProps {
  /** Largeur en dp. La hauteur suit les proportions du logo. */
  width?: number;
}

/** Logo d'origine, dans sa version pour fond sombre. Décoratif : « Amani Pro » est écrit à côté. */
export function AmaniMark({ width = 54 }: AmaniMarkProps) {
  const { leftInner, leftOuter, rightInner, rightOuter } = logoWaves;
  return (
    <Svg
      width={width}
      height={(width * LOGO_VIEWBOX.height) / LOGO_VIEWBOX.width}
      viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
      accessible={false}
    >
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d={leftInner.d} stroke={logoPalette.lilac} strokeWidth={leftInner.width} />
        <Path d={leftOuter.d} stroke={logoPalette.orchid} strokeWidth={leftOuter.width} />
        <Path d={rightInner.d} stroke={logoPalette.sky} strokeWidth={rightInner.width} />
        <Path d={rightOuter.d} stroke={logoPalette.sky} strokeWidth={rightOuter.width} />
      </G>
      <Path d={logoBrush} fill={logoPalette.white} />
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        {logoStrokes.map(({ d }) => (
          <Path key={d} d={d} stroke={logoPalette.rose} strokeWidth={LOGO_STROKE_WIDTH} />
        ))}
      </G>
      <Path d={logoDrop} fill={logoPalette.roseDrop} />
      <Ellipse {...logoDot} fill={logoPalette.roseDot} />
    </Svg>
  );
}
