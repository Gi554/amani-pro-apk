import { View } from 'react-native';
import { borders, radii, spacing, useTheme } from '../../theme';
import { Button } from '../actions/Button';
import { ProText } from '../text/ProText';

export interface ConfirmPanelProps {
  title: string;
  /** Ce qui va se passer, et pour qui. */
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}

/** Demande un second appui avant une action qui engage une autre personne. Remplace les actions. */
export function ConfirmPanel({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmPanelProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        borderWidth: borders.control,
        borderColor: colors.action,
      }}
    >
      <ProText variant="heading">{title}</ProText>
      <ProText>{message}</ProText>
      <Button label={confirmLabel} loading={busy} onPress={onConfirm} />
      <Button variant="outline" label="Retour" disabled={busy} onPress={onCancel} />
    </View>
  );
}
