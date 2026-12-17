import { Pressable, View } from 'react-native';
import Svg from 'react-native-svg';
import { radii, spacing, TableSurface, useTheme } from '../../theme';
import { ProText } from '../text/ProText';
import { Clip, Coin, Gathering, Headphones, NameCard, Pen } from './objects';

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
} as const;

export interface DeskTileProps {
  art: keyof typeof arts;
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
        <Art art={art} />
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

function Art({ art }: Pick<DeskTileProps, 'art'>) {
  const { colors } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ height: 108, backgroundColor: colors.paper }}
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
