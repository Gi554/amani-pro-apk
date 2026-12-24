import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clothColors, spacing, useTheme } from '../../theme';
import { ClothBand } from '../season/ClothBand';
import { BackRow } from './BackRow';

export interface PlainPageProps {
  onBack: () => void;
  backDisabled?: boolean;
  heading?: string;
  /** Sans tenue de saison : alerte, signalement. */
  plain?: boolean;
  children: ReactNode;
}

/** Page sans table illustrée, quand le contenu porte déjà ses dessins. */
export function PlainPage({ onBack, backDisabled, heading, plain, children }: PlainPageProps) {
  const { colors, scheme, season } = useTheme();
  const cloth = season !== null && !plain;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.paper }}
    >
      {cloth ? (
        // Le tissu continue sous l'heure et la batterie.
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: insets.top,
            backgroundColor: clothColors.ground,
          }}
        />
      ) : null}
      <StatusBar barStyle={cloth || scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: spacing.gutter,
          paddingBottom: spacing.lg + insets.bottom,
          gap: spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {cloth ? (
          // Annule l'espace entre les blocs : la ligne de retour suit les franges.
          <View style={{ marginBottom: -spacing.md }}>
            <ClothBand gutter={spacing.gutter} />
          </View>
        ) : null}
        <View style={{ minHeight: 56, justifyContent: 'center' }}>
          <BackRow onBack={onBack} disabled={backDisabled} heading={heading} />
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
