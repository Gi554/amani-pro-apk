import { useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { ClothGround, Threads } from './Cloth';
import { CELL, FRINGE, largeWeave } from './weave';

const BASE = 412;
/** Le dernier rang part à 86 % du temps, et chaque rang met 12 % à se poser. */
const LAST = 0.86;
const SLIDE = 0.12;

export interface WovenYearProps {
  /** De 0, rien n'est tissé, à 1, le pagne est terminé. Compatible avec le moteur natif. */
  progress: Animated.Value;
  width: number;
  /** Hauteur à ne pas dépasser, pour laisser la place au texte. */
  maxHeight: number;
}

/** Le grand pagne de l'ouverture : il se déroule pendant que les rangs arrivent des deux côtés. */
export function WovenYear({ progress, width, maxHeight }: WovenYearProps) {
  const total = 510 + FRINGE;
  const scale = Math.min(width / BASE, maxHeight / total);
  const columns = Math.ceil(width / scale / CELL);
  const { height, rows } = useMemo(() => largeWeave(columns), [columns]);
  const box = { width: width / scale, height: total * scale };
  const unroll = (from: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{ height: box.height, overflow: 'hidden' }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { overflow: 'hidden', transform: [{ translateY: unroll(-box.height) }] },
        ]}
      >
        <Animated.View style={{ transform: [{ translateY: unroll(box.height) }] }}>
          <Svg width={width} height={box.height} viewBox={`0 0 ${box.width} ${total}`}>
            <ClothGround columns={columns} height={height} />
          </Svg>
        </Animated.View>
      </Animated.View>
      {rows.map((row, index) => {
        const start = (row.y / height) * LAST;
        const inputRange = [start, start + SLIDE];
        return (
          <Animated.View
            key={row.y}
            style={{
              position: 'absolute',
              top: row.y * scale,
              left: 0,
              opacity: progress.interpolate({
                inputRange,
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange,
                    outputRange: [index % 2 ? 28 : -28, 0],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <Svg
              width={width}
              height={CELL * scale}
              viewBox={`0 ${row.y} ${box.width} ${CELL}`}
            >
              <Threads row={row} />
            </Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}
