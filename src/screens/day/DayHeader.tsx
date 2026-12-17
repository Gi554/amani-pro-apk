import { StatusBar, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { AmaniMark, IconButton, ProText } from '../../components';
import { Cup } from '../../components/desk/objects';
import { radii, spacing, TableSurface, useTheme } from '../../theme';

export interface DayHeaderProps {
  title: string;
  summary?: string;
  onOpenAlerts?: () => void;
}

/** Le bord de la table, avec la tasse du matin. */
export function DayHeader(props: DayHeaderProps) {
  return (
    <TableSurface>
      <Header {...props} />
    </TableSurface>
  );
}

function Header({ title, summary, onOpenAlerts }: DayHeaderProps) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const cup = fontScale <= 1.3 && width >= 340;
  return (
    <View
      style={{
        overflow: 'hidden',
        paddingTop: top,
        paddingHorizontal: spacing.gutter,
        paddingBottom: spacing.md + radii.page,
        backgroundColor: colors.paper,
      }}
    >
      <StatusBar barStyle="light-content" />
      {cup ? (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', right: -14, bottom: 0 }}
        >
          <Svg width={124} height={104} viewBox="0 0 124 104" accessible={false}>
            <Cup x={60} y={62} scale={0.95} rotate={-18} />
          </Svg>
        </View>
      ) : null}
      <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AmaniMark />
        <ProText variant="heading" accessibilityRole="text" style={{ flex: 1 }}>
          Amani Pro
        </ProText>
        {onOpenAlerts ? <IconButton icon="bell" label="Alertes" onPress={onOpenAlerts} /> : null}
      </View>
      <View style={{ paddingTop: spacing.xs, paddingRight: cup ? 100 : 0 }}>
        <ProText variant="title">{title}</ProText>
        {summary ? <ProText color="inkMuted">{summary}</ProText> : null}
      </View>
    </View>
  );
}
