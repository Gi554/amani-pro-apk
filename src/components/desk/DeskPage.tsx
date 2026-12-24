import type { ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PageSurface, radii, spacing, TableSurface, useTheme } from '../../theme';
import { AmaniMark } from '../brand/AmaniMark';
import { AmaniMarkIntro } from '../brand/AmaniMarkIntro';
import { BackRow } from '../layout/BackRow';
import { StepBar } from '../layout/StepBar';
import { useLaunch } from '../motion/useLaunch';
import { ClothBand } from '../season/ClothBand';
import { ProText } from '../text/ProText';
import { DeskScene, type DeskSceneName } from './DeskScene';

export interface DeskPageProps {
  scene: DeskSceneName;
  /** Affiche la flèche de retour. Sans elle, le logo et « Amani Pro » prennent sa place. */
  onBack?: () => void;
  backDisabled?: boolean;
  /** À côté de la flèche de retour. */
  heading?: string;
  /** Avancement affiché en haut de la page, à partir de 1. */
  step?: { current: number; total: number };
  /** Sans tenue de saison : appel, signalement. */
  plain?: boolean;
  children: ReactNode;
}

/** La table illustrée en haut, la page claire posée dessus. Défile et suit le clavier. */
export function DeskPage({ step, children, ...desk }: DeskPageProps) {
  return (
    <TableSurface>
      <Desk {...desk}>
        <PageSurface>
          <Page>
            {step ? <StepBar {...step} /> : null}
            {children}
          </Page>
        </PageSurface>
      </Desk>
    </TableSurface>
  );
}

/** À l'ouverture, les objets se posent sur la table. Le texte, lui, est lisible tout de suite. */
const settle = (time: Animated.Value) => ({
  opacity: time.interpolate({ inputRange: [0, 350], outputRange: [0, 1], extrapolate: 'clamp' }),
  transform: [
    {
      translateY: time.interpolate({
        inputRange: [0, 600],
        outputRange: [18, 0],
        easing: Easing.out(Easing.cubic),
        extrapolate: 'clamp',
      }),
    },
  ],
});

function Desk({ scene, onBack, backDisabled, heading, plain, children }: Omit<DeskPageProps, 'step'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const { time, moving } = useLaunch();
  // Petit écran ou grand texte : le dessin laisse la place au formulaire.
  const room = height / Math.max(1, fontScale);
  const art = room < 560 ? 130 : room < 760 ? 190 : 260;
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.paper }}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {plain ? null : <ClothBand />}
        <View style={{ minHeight: 56, justifyContent: 'center', paddingHorizontal: spacing.gutter }}>
          {onBack ? (
            <BackRow onBack={onBack} disabled={backDisabled} heading={heading} />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              {moving ? <AmaniMarkIntro time={time} /> : <AmaniMark />}
              <ProText variant="heading" accessibilityRole="text">
                Amani Pro
              </ProText>
            </View>
          )}
        </View>
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{ height: art, overflow: 'hidden' }}
        >
          <Animated.View style={[StyleSheet.absoluteFill, moving ? settle(time) : null]}>
            <DeskScene name={scene} />
          </Animated.View>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Page({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={{
        flexGrow: 1,
        marginTop: -radii.page,
        paddingTop: spacing.lg,
        paddingHorizontal: spacing.gutter,
        paddingBottom: spacing.lg + bottom,
        gap: spacing.md,
        borderTopLeftRadius: radii.page,
        borderTopRightRadius: radii.page,
        backgroundColor: colors.paper,
      }}
    >
      {children}
    </View>
  );
}
