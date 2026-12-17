import { Pressable, View } from 'react-native';
import Svg from 'react-native-svg';
import { borders, deskColors, radii, spacing, useTheme } from '../../theme';
import { RadioMark } from '../forms/RadioMark';
import { ProText } from '../text/ProText';
import { Basket, Calabash, Cup, Glasses, Notebook, Pen, Sprig } from './objects';

const cards = {
  professional: {
    art: (
      <>
        <Notebook x={176} y={92} scale={0.86} rotate={-7} />
        <Glasses x={312} y={66} scale={0.82} rotate={-10} />
        <Pen x={306} y={128} scale={0.75} rotate={62} />
        <Cup x={40} y={48} scale={0.7} rotate={160} />
      </>
    ),
  },
  spiritual: {
    art: (
      <>
        <Basket x={182} y={104} />
        <Cup x={146} y={92} scale={0.62} rotate={200} />
        <Cup x={220} y={118} scale={0.62} rotate={20} />
        <Calabash x={326} y={50} scale={0.8} />
        <Sprig x={40} y={104} scale={0.85} rotate={-18} onLight />
      </>
    ),
  },
} as const;

export interface RoleCardProps {
  art: keyof typeof cards;
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}

/** Grand choix illustré, à placer dans un groupe de boutons radio. */
export function RoleCard({ art, title, description, selected, onPress }: RoleCardProps) {
  const { colors } = useTheme();
  const { art: drawing } = cards[art];
  const background = art === 'spiritual' ? deskColors.lavender : colors.table;
  const border = selected ? borders.focus : borders.control;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        // Le contenu ne bouge pas quand le contour s'épaissit.
        margin: borders.focus - border,
        borderWidth: border,
        borderColor: selected ? colors.action : colors.control,
        borderRadius: radii.button,
        overflow: 'hidden',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ height: 160, backgroundColor: background }}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 364 172"
          preserveAspectRatio="xMidYMid slice"
          accessible={false}
        >
          {drawing}
        </Svg>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          padding: spacing.md,
        }}
      >
        <View style={{ flex: 1 }}>
          <ProText variant="bodyStrong">{title}</ProText>
          <ProText variant="caption" color="inkMuted">
            {description}
          </ProText>
        </View>
        <RadioMark selected={selected} />
      </View>
    </Pressable>
  );
}
