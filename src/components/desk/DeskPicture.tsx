import { View } from 'react-native';
import { radii, TableSurface, useTheme } from '../../theme';
import { DeskScene } from './DeskScene';

/** Un coin de table, pour les pages qui n'ont rien à lister. */
export function DeskPicture() {
  return (
    <TableSurface>
      <Table />
    </TableSurface>
  );
}

function Table() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 190,
        overflow: 'hidden',
        borderRadius: radii.page,
        backgroundColor: colors.paper,
      }}
    >
      <DeskScene name="calm" />
    </View>
  );
}
