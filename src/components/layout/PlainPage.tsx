import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, useTheme } from '../../theme';
import { BackRow } from './BackRow';

export interface PlainPageProps {
  onBack: () => void;
  backDisabled?: boolean;
  heading?: string;
  children: ReactNode;
}

/** Page sans table illustrée, quand le contenu porte déjà ses dessins. */
export function PlainPage({ onBack, backDisabled, heading, children }: PlainPageProps) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.paper }}
    >
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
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
        <View style={{ minHeight: 56, justifyContent: 'center' }}>
          <BackRow onBack={onBack} disabled={backDisabled} heading={heading} />
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
