import { StatusBar, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { radii, spacing, TableSurface, useTheme } from '../../theme';
import { IconButton } from '../actions/IconButton';
import { AmaniMark } from '../brand/AmaniMark';
import { BackRow } from '../layout/BackRow';
import { ProText } from '../text/ProText';
import { ClosedNotebook, Cup, Glasses, Phone } from './objects';

export interface DeskHeaderProps {
  title: string;
  summary?: string;
  /** Objet posé au bord de la table. */
  object?: 'cup' | 'notebook' | 'glasses' | 'phone';
  onOpenAlerts?: () => void;
  /** Page ouverte depuis un onglet : la flèche de retour remplace le logo. */
  onBack?: () => void;
  /** À côté de la flèche de retour. */
  heading?: string;
}

/** Haut d'un onglet : le bord de la table, avec un objet. */
export function DeskHeader(props: DeskHeaderProps) {
  return (
    <TableSurface>
      <Header {...props} />
    </TableSurface>
  );
}

function Header({
  title,
  summary,
  object = 'cup',
  onOpenAlerts,
  onBack,
  heading,
}: DeskHeaderProps) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const room = fontScale <= 1.3 && width >= 340;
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
      {room ? (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', right: -14, bottom: 0 }}
        >
          <Svg width={124} height={104} viewBox="0 0 124 104" accessible={false}>
            {object === 'cup' ? (
              <Cup x={60} y={62} scale={0.95} rotate={-18} />
            ) : object === 'notebook' ? (
              <ClosedNotebook x={64} y={78} scale={0.66} rotate={-12} />
            ) : object === 'glasses' ? (
              <Glasses x={56} y={62} scale={0.86} rotate={-14} />
            ) : (
              <Phone face="call" x={58} y={78} scale={0.8} rotate={-12} />
            )}
          </Svg>
        </View>
      ) : null}
      {onBack ? (
        <View style={{ minHeight: 56, justifyContent: 'center' }}>
          <BackRow onBack={onBack} heading={heading} />
        </View>
      ) : (
        <View
          style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
        >
          <AmaniMark />
          <ProText variant="heading" accessibilityRole="text" style={{ flex: 1 }}>
            Amani Pro
          </ProText>
          {onOpenAlerts ? <IconButton icon="bell" label="Alertes" onPress={onOpenAlerts} /> : null}
        </View>
      )}
      <View style={{ paddingTop: spacing.xs, paddingRight: room ? 100 : 0 }}>
        <ProText variant="title">{title}</ProText>
        {summary ? <ProText color="inkMuted">{summary}</ProText> : null}
      </View>
    </View>
  );
}
