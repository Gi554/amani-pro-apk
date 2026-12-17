import { View } from 'react-native';
import { radii, sizes, spacing, useTheme } from '../../theme';
import { TextLink } from '../actions/TextLink';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';
import { linkText, type LinkState } from './connectionText';

export interface ConnectionBannerProps {
  state: LinkState;
  /** Proposé quand la connexion revient. */
  onRefresh?: () => void;
  refreshing?: boolean;
}

/**
 * Bandeau d'état du réseau, en haut d'une page. Pas de rouge, et rien qui pousse à renvoyer :
 * il dit seulement ce que l'on voit et ce qui part.
 */
export function ConnectionBanner({ state, onRefresh, refreshing = false }: ConnectionBannerProps) {
  const { colors } = useTheme();
  const { title, message } = linkText[state];
  const waiting = state !== 'back';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        minHeight: sizes.touch,
        flexDirection: 'row',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.field,
        backgroundColor: waiting ? colors.surface : colors.tint,
      }}
    >
      <Icon
        name={state === 'back' ? 'check' : 'flip'}
        color={waiting ? colors.ink : colors.onTint}
      />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong" color={waiting ? 'ink' : 'onTint'}>
          {title}
        </ProText>
        <ProText color={waiting ? 'ink' : 'onTint'}>{message}</ProText>
        {state === 'back' && onRefresh ? (
          <TextLink label="Actualiser" disabled={refreshing} onPress={onRefresh} />
        ) : null}
      </View>
    </View>
  );
}
