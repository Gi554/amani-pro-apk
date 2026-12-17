import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ProText } from '../../components';
import { borders, spacing, useTheme } from '../../theme';
import { RoundAction } from './RoundAction';
import { duration, spokenDuration } from './chatRules';

export interface VoiceMessageProps {
  /** Envoyé par vous : mêmes couleurs que la bulle. */
  mine?: boolean;
  /** `idle` tant que le vocal n'a pas été ouvert. */
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'failed' | 'unavailable';
  positionMs?: number;
  /** Inconnue avant la première ouverture. */
  durationMs?: number;
  /** Écoute, suspend ou réessaie. */
  onToggle: () => void;
}

const WAVE = 'M4 18C14 18 14 5 25 5s11 26 23 26S60 5 71 5s11 26 23 26 11-13 22-13';

/** Contenu d'une bulle vocale. Le lecteur reste en dehors de l'écran. */
export function VoiceMessage({
  mine = false,
  status,
  positionMs = 0,
  durationMs,
  onToggle,
}: VoiceMessageProps) {
  const { colors } = useTheme();
  const tone = mine ? 'onAction' : 'ink';
  const playing = status === 'playing';
  const time =
    durationMs === undefined
      ? 'Message vocal'
      : positionMs > 0
        ? `${duration(positionMs)} sur ${duration(durationMs)}`
        : duration(durationMs);
  const text =
    status === 'loading'
      ? 'Ouverture du vocal…'
      : status === 'failed'
        ? 'Lecture impossible. Réessayez.'
        : status === 'unavailable'
          ? 'Lecture indisponible sur ce téléphone.'
          : time;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <RoundAction
        icon={playing ? 'pause' : 'play'}
        label={[
          playing ? 'Suspendre le vocal' : 'Écouter le vocal',
          durationMs === undefined ? '' : spokenDuration(durationMs),
        ]
          .filter(Boolean)
          .join(', ')}
        inverted={mine}
        busy={status === 'loading'}
        disabled={status === 'unavailable'}
        onPress={onToggle}
      />
      <View style={{ flexShrink: 1 }}>
        {status === 'failed' || status === 'unavailable' ? null : (
          <Svg width={120} height={36} viewBox="0 0 120 36" accessible={false}>
            <Path
              d={WAVE}
              fill="none"
              stroke={mine ? colors.onAction : colors.action}
              strokeWidth={borders.thread}
              strokeLinecap="round"
              opacity={status === 'idle' || status === 'loading' ? 0.6 : 1}
            />
          </Svg>
        )}
        <ProText variant="caption" color={tone}>
          {text}
        </ProText>
      </View>
    </View>
  );
}
