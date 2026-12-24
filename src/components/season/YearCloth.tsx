import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg from 'react-native-svg';
import { ClothGround, Threads } from './Cloth';
import { CELL, FRINGE, smallWeave } from './weave';

/** Largeur pour laquelle le motif est dessiné, en dp. */
const BASE = 412;

/** Le pagne « 2027 », en haut de la Journée. Décoratif : l'année n'est pas une information. */
export function YearCloth({ gutter = 0 }: { gutter?: number }) {
  const { width } = useWindowDimensions();
  // Sur un écran large, le tissu s'allonge au lieu de grandir.
  const scale = Math.min(1.25, width / BASE);
  const columns = Math.ceil(width / scale / CELL);
  const { height, rows } = useMemo(() => smallWeave(columns), [columns]);
  const box = height + FRINGE;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{ marginHorizontal: -gutter }}
    >
      <Svg
        width={width}
        height={box * scale}
        viewBox={`0 0 ${width / scale} ${box}`}
        accessible={false}
      >
        <ClothGround columns={columns} height={height} />
        {rows.map((row) => (
          <Threads key={row.y} row={row} />
        ))}
      </Svg>
    </View>
  );
}
