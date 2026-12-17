import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import { TabBar, type TabBarProps } from './TabBar';

export interface WorkspaceFrameProps extends TabBarProps {
  /** L'écran de l'onglet ouvert. Il gère son défilement et le haut de l'écran. */
  children: ReactNode;
}

/** Écran d'un onglet, avec la barre du bas. Réservé aux comptes ouverts. */
export function WorkspaceFrame({ children, ...bar }: WorkspaceFrameProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ flex: 1 }}>{children}</View>
      <TabBar {...bar} />
    </View>
  );
}
