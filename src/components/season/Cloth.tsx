import { Path, Rect } from 'react-native-svg';
import { clothColors } from '../../theme';
import { CELL, fringe, seams, STITCH_WIDTH, type WeaveRow } from './weave';

/** Le tissu nu : fond, coutures et franges. */
export function ClothGround({ columns, height }: { columns: number; height: number }) {
  const { plain, gold } = fringe(columns, height);
  return (
    <>
      <Path d={plain} stroke={clothColors.fringe} strokeWidth={4} strokeLinecap="round" />
      <Path d={gold} stroke={clothColors.gold} strokeWidth={4} strokeLinecap="round" />
      <Rect x={0} y={0} width={columns * CELL} height={height} fill={clothColors.ground} />
      <Path d={seams(columns, height)} stroke={clothColors.seam} strokeWidth={2} />
    </>
  );
}

export function Threads({ row }: { row: WeaveRow }) {
  return (
    <Path
      d={row.path}
      stroke={clothColors[row.thread]}
      strokeWidth={STITCH_WIDTH}
      strokeLinecap="round"
    />
  );
}
