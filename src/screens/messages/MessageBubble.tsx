import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ProText } from '../../components';
import { radii, spacing, useTheme } from '../../theme';

export interface MessageBubbleProps {
  mine: boolean;
  time: string;
  /** Pseudonyme, dans un groupe. */
  author?: string;
  /** Texte du message, ou un lecteur vocal. */
  children: ReactNode;
}

/** Le côté et un coin droit disent qui parle, pas seulement la couleur. */
export function MessageBubble({ mine, time, author, children }: MessageBubbleProps) {
  const { colors } = useTheme();
  const text = typeof children === 'string';
  const tone = mine ? 'onAction' : 'ink';
  const who = mine ? 'Vous' : (author ?? 'Reçu');
  return (
    <View
      accessible={text}
      accessibilityLabel={text ? `${who}, ${time}. ${children}` : undefined}
      style={{
        maxWidth: '86%',
        alignSelf: mine ? 'flex-end' : 'flex-start',
        gap: spacing.xxs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.bubble,
        borderBottomLeftRadius: mine ? radii.bubble : spacing.xxs,
        borderBottomRightRadius: mine ? spacing.xxs : radii.bubble,
        backgroundColor: mine ? colors.action : colors.surface,
      }}
    >
      {author && !mine ? (
        <ProText variant="captionStrong" color={tone}>
          {author}
        </ProText>
      ) : null}
      {text ? <ProText color={tone}>{children}</ProText> : children}
      <ProText
        variant="caption"
        color={tone}
        accessibilityLabel={text ? undefined : `${who}, ${time}`}
      >
        {time}
      </ProText>
    </View>
  );
}
