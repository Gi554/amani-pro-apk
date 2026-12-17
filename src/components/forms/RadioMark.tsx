import { View } from 'react-native';
import { borders, useTheme } from '../../theme';

/** Dessin du rond. L'état est annoncé par la ligne qui le contient. */
export function RadioMark({ selected }: { selected: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: selected ? 0 : borders.control,
        borderColor: colors.control,
        backgroundColor: selected ? colors.action : 'transparent',
      }}
    >
      {selected ? (
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.onAction }} />
      ) : null}
    </View>
  );
}
