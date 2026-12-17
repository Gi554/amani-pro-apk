import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { ProText } from '../../components';
import { borders, spacing, useTheme } from '../../theme';
import {
  describePoints,
  measures,
  PERIOD,
  pointsOf,
  runs,
  type Measure,
  type Point,
  type SharedEntry,
} from './peopleRules';

const WIDTH = 300;
const HEIGHT = 120;
const EDGE = 8;

const x = ({ day }: Point): number => EDGE + (day * (WIDTH - 2 * EDGE)) / (PERIOD - 1);
const y = ({ value }: Point): number => HEIGHT - EDGE - ((value - 1) * (HEIGHT - 2 * EDGE)) / 4;

export interface MeasureChartProps {
  entries: readonly SharedEntry[];
  measure: Measure;
  now: number;
}

/** Le fil d'une mesure sur trente jours. Pas de seuil ni de couleur d'alarme : ce n'est pas un diagnostic. */
export function MeasureChart({ entries, measure, now }: MeasureChartProps) {
  const { colors } = useTheme();
  const points = pointsOf(entries, measure, now);
  const { label, low, high } = measures[measure];
  const last = points.at(-1);
  return (
    <View
      accessible
      accessibilityLabel={`${label}. ${describePoints(points)} 1 : ${low}. 5 : ${high}.`}
      style={{ gap: spacing.xs }}
    >
      <ProText variant="caption" color="inkMuted">{`5 : ${high}`}</ProText>
      <View style={{ width: '100%', aspectRatio: WIDTH / HEIGHT }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} accessible={false}>
          {[1, 3, 5].map((value) => (
            <Line
              key={value}
              x1={0}
              x2={WIDTH}
              y1={y({ day: 0, value })}
              y2={y({ day: 0, value })}
              stroke={colors.line}
              strokeWidth={1.5}
            />
          ))}
          {runs(points).map((run) => (
            <Path
              key={run[0]?.day}
              d={run.map((point, index) => `${index ? 'L' : 'M'}${x(point)} ${y(point)}`).join('')}
              fill="none"
              stroke={colors.action}
              strokeWidth={borders.focus}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {points.map((point) => (
            <Circle
              key={point.day}
              cx={x(point)}
              cy={y(point)}
              r={point === last ? 6 : 3.5}
              fill={colors.action}
            />
          ))}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <ProText variant="caption" color="inkMuted">{`1 : ${low}`}</ProText>
        <ProText variant="caption" color="inkMuted">
          Aujourd’hui
        </ProText>
      </View>
      <ProText>{describePoints(points)}</ProText>
    </View>
  );
}
