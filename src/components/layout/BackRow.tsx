import { View } from 'react-native';
import { spacing } from '../../theme';
import { IconButton } from '../actions/IconButton';
import { ProText } from '../text/ProText';

export interface BackRowProps {
  onBack: () => void;
  disabled?: boolean;
  heading?: string;
}

export function BackRow({ onBack, disabled, heading }: BackRowProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
      {/* L'icône s'aligne sur la marge, sa zone d'appui déborde. */}
      <View style={{ marginLeft: -spacing.sm }}>
        <IconButton icon="back" label="Retour" onPress={onBack} disabled={disabled} />
      </View>
      {heading ? (
        <ProText color="inkMuted" style={{ flex: 1 }}>
          {heading}
        </ProText>
      ) : null}
    </View>
  );
}
