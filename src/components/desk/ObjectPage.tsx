import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { radii, spacing, useTheme } from '../../theme';
import { useBack } from '../layout/useBack';
import { DeskHeader, type DeskHeaderProps } from './DeskHeader';

export interface ObjectPageProps
  extends Pick<DeskHeaderProps, 'title' | 'summary' | 'object' | 'heading'> {
  refreshing: boolean;
  onRefresh: () => void;
  onBack: () => void;
  children: ReactNode;
}

/** Page ouverte depuis l'onglet Espace. `heading` nomme la page où mène le retour. */
export function ObjectPage({
  refreshing,
  onRefresh,
  onBack,
  heading = 'Espace',
  children,
  ...header
}: ObjectPageProps) {
  const { colors } = useTheme();
  useBack(onBack);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <DeskHeader {...header} onBack={onBack} heading={heading} />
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
