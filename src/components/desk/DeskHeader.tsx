import { StatusBar, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { radii, spacing, TableSurface, useTheme } from '../../theme';
import { IconButton } from '../actions/IconButton';
import { AmaniMark } from '../brand/AmaniMark';
import { BackRow } from '../layout/BackRow';
import { ClothBand } from '../season/ClothBand';
import { YearCloth } from '../season/YearCloth';
import { ProText } from '../text/ProText';
import {
  Binder,
  Armchair,
  Calendar,
  Clip,
  ClosedNotebook,
  Coin,
  Cup,
  Envelope,
  Gathering,
  Key,
  Ledger,
  Memo,
  Headphones,
  NameCard,
  Phone,
  Receipt,
  Tag,
  Tray,
} from './objects';

/** Un objet par partie de l'application : on reconnaît la page avant de lire son titre. */
const objects = {
  /** Journée */
  cup: <Cup x={60} y={62} scale={0.95} rotate={-18} />,
  key: <Key x={64} y={64} scale={0.74} rotate={-28} />,
  /** Agenda */
  calendar: <Calendar x={62} y={72} scale={0.74} rotate={-10} />,
  /** Personnes suivies */
  armchair: <Armchair x={64} y={62} scale={0.8} rotate={-14} />,
  /** Messages */
  envelope: <Envelope x={66} y={62} scale={0.64} rotate={-10} />,
  /** Revenus */
  coins: (
    <>
      <Coin x={74} y={38} scale={0.82} rotate={12} />
      <Coin x={40} y={70} scale={0.92} rotate={-10} />
      <Coin x={88} y={84} scale={0.86} rotate={4} />
    </>
  ),
  /** Réclamations */
  receipt: <Receipt x={62} y={82} scale={0.78} rotate={-10} />,
  /** Tarifs */
  tag: (
    <>
      <Tag x={44} y={76} scale={0.74} rotate={-20} />
      <Tag x={90} y={74} scale={0.66} rotate={16} />
    </>
  ),
  /** Une demande à écrire */
  notebook: <ClosedNotebook x={64} y={78} scale={0.66} rotate={-12} />,
  /** Espace */
  tray: <Tray x={66} y={66} scale={0.68} rotate={-9} />,
  /** Profil public */
  card: <NameCard x={64} y={64} scale={0.74} rotate={-9} />,
  /** Notifications */
  notes: (
    <>
      <Memo x={46} y={70} scale={0.78} rotate={-14} light />
      <Memo x={84} y={58} scale={0.8} rotate={9} />
    </>
  ),
  /** Ressources */
  media: (
    <>
      <Clip x={44} y={44} scale={0.58} rotate={-12} />
      <Headphones x={78} y={74} scale={0.66} rotate={14} />
    </>
  ),
  /** Historique */
  binder: (
    <>
      <Binder x={48} y={70} scale={0.6} rotate={-16} light />
      <Binder x={86} y={64} scale={0.62} rotate={8} />
    </>
  ),
  /** Activité */
  chart: <Ledger x={70} y={66} scale={0.6} rotate={-11} />,
  /** Groupes de parole */
  gathering: <Gathering x={62} y={62} scale={0.62} />,
  /** Retraits */
  phone: <Phone face="call" x={58} y={78} scale={0.8} rotate={-12} />,
} as const;

export interface DeskHeaderProps {
  title: string;
  summary?: string;
  /** Objet posé au bord de la table. */
  object?: keyof typeof objects;
  onOpenAlerts?: () => void;
  /** Page ouverte depuis un onglet : la flèche de retour remplace le logo. */
  onBack?: () => void;
  /** À côté de la flèche de retour. */
  heading?: string;
  /**
   * Tenue de saison : une bordure par défaut, `year` pour le grand pagne à la place de l'objet,
   * `none` quand une alerte attend. Sans effet hors saison.
   */
  cloth?: 'band' | 'year' | 'none';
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
  cloth = 'band',
}: DeskHeaderProps) {
  const { colors, season } = useTheme();
  const { top } = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const year = season !== null && cloth === 'year';
  const room = !year && fontScale <= 1.3 && width >= 340;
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
            {objects[object]}
          </Svg>
        </View>
      ) : null}
      {cloth === 'band' ? <ClothBand gutter={spacing.gutter} /> : null}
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
      {year ? (
        <View style={{ paddingVertical: spacing.xs }}>
          <YearCloth gutter={spacing.gutter} />
        </View>
      ) : null}
      <View style={{ paddingTop: spacing.xs, paddingRight: room ? 100 : 0 }}>
        <ProText variant="title">{title}</ProText>
        {summary ? <ProText color="inkMuted">{summary}</ProText> : null}
      </View>
    </View>
  );
}
