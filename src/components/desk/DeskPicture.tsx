import { View } from 'react-native';
import { radii, TableSurface, useTheme } from '../../theme';
import { DeskScene, type DeskSceneName } from './DeskScene';

export interface DeskPictureProps {
  /** Chaque partie de l'application a la sienne. `unplugged` quand la lecture a échoué. */
  scene: DeskSceneName;
}

/** Un coin de table, pour les pages qui n'ont rien à lister. */
export function DeskPicture({ scene }: DeskPictureProps) {
  return (
    <TableSurface>
      <Table scene={scene} />
    </TableSurface>
  );
}

function Table({ scene }: { scene: DeskSceneName }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{
        // Les scènes sont centrées dans le haut du dessin, large de 412 sur 215.
        aspectRatio: 412 / 215,
        overflow: 'hidden',
        borderRadius: radii.page,
        backgroundColor: colors.paper,
      }}
    >
      <DeskScene name={scene} />
    </View>
  );
}
