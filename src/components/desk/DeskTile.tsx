import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg from 'react-native-svg';
import { radii, spacing, TableSurface, useTheme } from '../../theme';
import { ProText } from '../text/ProText';
import {
  Clip,
  Coin,
  Gathering,
  Headphones,
  Microphone,
  NameCard,
  Pen,
  Photo,
  Player,
  Sheet,
} from './objects';

const arts = {
  coins: (
    <>
      <Coin x={62} y={48} scale={0.86} rotate={-10} />
      <Coin x={108} y={62} scale={1} rotate={12} />
      <Coin x={148} y={40} scale={0.78} rotate={4} />
    </>
  ),
  gathering: <Gathering x={100} y={57} scale={0.5} />,
  media: (
    <>
      <Clip x={68} y={54} scale={0.72} rotate={-8} />
      <Headphones x={142} y={52} scale={0.66} rotate={12} />
    </>
  ),
  card: (
    <>
      <NameCard x={88} y={52} scale={0.8} rotate={-6} />
      <Pen x={168} y={54} scale={0.62} rotate={24} />
    </>
  ),
  video: <Player x={100} y={53} scale={0.74} rotate={-6} />,
  audio: <Microphone x={96} y={54} scale={0.56} rotate={22} />,
  podcast: <Headphones x={100} y={50} scale={0.8} rotate={-8} />,
  document: <Sheet x={100} y={62} scale={0.66} rotate={-7} />,
  image: <Photo x={100} y={55} scale={0.74} rotate={7} />,
} as const;

export type DeskArt = keyof typeof arts;

export interface DeskTileProps {
  art: DeskArt;
  label: string;
  detail?: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Entrée illustrée : un coin de table, puis son nom. À ranger à deux par ligne. */
export function DeskTile({ art, label, detail, onPress, disabled = false }: DeskTileProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        overflow: 'hidden',
        borderRadius: radii.page,
        backgroundColor: colors.surface,
        opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
      })}
    >
      <TableSurface>
        <Art art={art} height={108} />
      </TableSurface>
      <View style={{ gap: spacing.xxs, padding: spacing.md }}>
        <ProText variant="bodyStrong">{label}</ProText>
        {detail ? (
          <ProText variant="caption" color="inkMuted">
            {detail}
          </ProText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Vignette d'une ligne de liste. Décorative : le format est aussi écrit. Laisse la place au grand texte. */
export function DeskThumb({ art }: Pick<DeskTileProps, 'art'>) {
  const { fontScale } = useWindowDimensions();
  if (fontScale > 1.3) return null;
  return (
    <View style={{ width: 96, overflow: 'hidden', borderRadius: radii.field }}>
      <TableSurface>
        <Art art={art} height={72} />
      </TableSurface>
    </View>
  );
}

function Art({ art, height }: Pick<DeskTileProps, 'art'> & { height: number }) {
  const { colors } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ height, backgroundColor: colors.paper }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 200 108"
        preserveAspectRatio="xMidYMid meet"
        accessible={false}
      >
        {arts[art]}
      </Svg>
    </View>
  );
}
