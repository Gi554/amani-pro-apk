import { View } from 'react-native';
import { borders, radii, spacing, useTheme } from '../../theme';
import { Button } from '../actions/Button';
import { IconButton } from '../actions/IconButton';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';
import { describeDocument } from './describeDocument';
import { FieldFrame } from './FieldFrame';

export interface PickedDocument {
  name: string;
  /** Type MIME. */
  type: string;
  /** Taille en octets. */
  size: number;
}

export interface DocumentFieldProps {
  label: string;
  document?: PickedDocument;
  /** Ouvre le sélecteur du téléphone. */
  onPick: () => void;
  onRemove: () => void;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export function DocumentField({
  label,
  document,
  onPick,
  onRemove,
  hint,
  error,
  disabled = false,
}: DocumentFieldProps) {
  const { colors } = useTheme();
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {document ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingLeft: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radii.field,
            borderWidth: borders.control,
            borderColor: colors.control,
          }}
        >
          <Icon name="attach" />
          <View accessible style={{ flex: 1 }}>
            <ProText variant="bodyStrong" numberOfLines={2}>
              {document.name}
            </ProText>
            <ProText variant="caption" color="inkMuted">
              {describeDocument(document.type, document.size)}
            </ProText>
          </View>
          <IconButton
            icon="close"
            label="Retirer ce document"
            onPress={onRemove}
            disabled={disabled}
          />
        </View>
      ) : null}
      <Button
        label={document ? 'Choisir un autre document' : 'Choisir un document'}
        variant="outline"
        icon={document ? undefined : 'attach'}
        onPress={onPick}
        disabled={disabled}
      />
    </FieldFrame>
  );
}
