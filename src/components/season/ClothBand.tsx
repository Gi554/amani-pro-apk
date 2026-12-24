import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg from 'react-native-svg';
import { useTheme } from '../../theme';
import { ClothGround, Threads } from './Cloth';
import { CELL, zigzag } from './weave';

const HEIGHT = 32;
const BOX = 44;

export interface ClothBandProps {
  /** Marge latérale du parent, à traverser pour toucher les deux bords. */
  gutter?: number;
}

/** Bordure tissée en haut d'une page. Rien en dehors de la tenue 2027. Décorative. */
export function ClothBand({ gutter = 0 }: ClothBandProps) {
  const { season } = useTheme();
  const { width } = useWindowDimensions();
  const columns = Math.ceil(width / CELL);
  const rows = useMemo(() => zigzag(columns, 1, true), [columns]);
  if (!season) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{ marginHorizontal: -gutter }}
    >
      <Svg width={width} height={BOX} viewBox={`0 0 ${width} ${BOX}`} accessible={false}>
        <ClothGround columns={columns} height={HEIGHT} />
        {rows.map((row) => (
          <Threads key={row.y} row={row} />
        ))}
      </Svg>
    </View>
  );
}
