import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { DeskHeader, useBack, type DeskHeaderProps } from '../../components';
import { radii, spacing, useTheme } from '../../theme';

interface FinancePageProps extends Pick<DeskHeaderProps, 'title' | 'summary' | 'object'> {
  refreshing: boolean;
  onRefresh: () => void;
  onBack: () => void;
  children: ReactNode;
}

/** Page de l'argent, ouverte depuis l'onglet Espace. */
export function FinancePage({ refreshing, onRefresh, onBack, children, ...header }: FinancePageProps) {
  const { colors } = useTheme();
  useBack(onBack);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <DeskHeader {...header} onBack={onBack} heading="Espace" />
      <View
        style={{
          flexGrow: 1,
          gap: spacing.lg,
          marginTop: -radii.page,
          padding: spacing.gutter,
          borderTopLeftRadius: radii.page,
          borderTopRightRadius: radii.page,
          backgroundColor: colors.paper,
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}
