import { View } from 'react-native';
import { radii, spacing, useTheme } from '../../theme';
import { Button } from '../actions/Button';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';
import { sentText, type SentKind } from './connectionText';

export interface UncertainSendProps {
  kind: SentKind;
  /** Vérifie sur le serveur : relit la conversation, les paiements, les retraits ou la liste. */
  onCheck: () => void;
  checking?: boolean;
  /** Texte saisi, gardé tel quel pour pouvoir être copié. Jamais renvoyé d'ici. */
  kept?: string;
}

/**
 * Un envoi sans réponse : il est peut-être enregistré. La seule action proposée est de vérifier.
 * Aucun bouton « Renvoyer » : un second envoi ferait un doublon, ou un second paiement.
 */
export function UncertainSend({ kind, onCheck, checking = false, kept }: UncertainSendProps) {
  const { colors } = useTheme();
  const { title, message, check } = sentText[kind];
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Icon name="alert" />
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <ProText variant="bodyStrong">{title}</ProText>
          <ProText>{message}</ProText>
        </View>
      </View>
      {kept?.trim() ? (
        <View style={{ gap: spacing.xxs }}>
          <ProText variant="caption" color="inkMuted">
            Votre texte, à copier si besoin
          </ProText>
          <ProText selectable>{kept.trim()}</ProText>
        </View>
      ) : null}
      <Button label={check} loading={checking} onPress={onCheck} />
    </View>
  );
}
