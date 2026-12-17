import type { ReactNode } from 'react';
import {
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
import { BackRow } from '../layout/BackRow';
import { StepBar } from '../layout/StepBar';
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

function Desk({ scene, onBack, backDisabled, heading, children }: Omit<DeskPageProps, 'step'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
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
        <View style={{ minHeight: 56, justifyContent: 'center', paddingHorizontal: spacing.gutter }}>
          {onBack ? (
            <BackRow onBack={onBack} disabled={backDisabled} heading={heading} />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AmaniMark />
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
          <View style={StyleSheet.absoluteFill}>
            <DeskScene name={scene} />
          </View>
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
