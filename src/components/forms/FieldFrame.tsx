import type { ReactNode } from 'react';
import { View } from 'react-native';
import { spacing } from '../../theme';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';

export interface FieldFrameProps {
  label: string;
  hint?: string;
  /** Signalée par une icône et un texte, jamais par du rouge. */
  error?: string;
  children: ReactNode;
}

/** Libellé, aide et erreur communs à tous les champs. */
export function FieldFrame({ label, hint, error, children }: FieldFrameProps) {
  return (
    <View style={{ gap: spacing.xs }}>
      {/* Déjà annoncé par le champ lui-même. */}
      <ProText variant="bodyStrong" importantForAccessibility="no">
        {label}
      </ProText>
      {children}
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: spacing.xs }}>
          <Icon name="alert" size={20} />
          <ProText variant="captionStrong" style={{ flex: 1 }}>
            {error}
          </ProText>
        </View>
      ) : hint ? (
        <ProText variant="caption" color="inkMuted">
          {hint}
        </ProText>
      ) : null}
    </View>
  );
}
