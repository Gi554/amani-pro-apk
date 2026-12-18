import { useEffect, useState } from 'react';
import { StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, DeskScene, Loading, ProText } from '../../components';
import { spacing, TableSurface, useTheme } from '../../theme';
import { duration, spokenDuration } from '../messages/chatRules';
import { RecordingWave } from './RecordingWave';

export interface RecordingViewProps {
  /** Autorisation en cours, micro ouvert, ou fichier en préparation. */
  phase: 'permission' | 'recording' | 'finishing';
  limitMs: number;
  onFinish: () => void;
  onCancel: () => void;
}

/** Le micro est ouvert : rien d'autre à l'écran. */
export function RecordingView(props: RecordingViewProps) {
  return (
    <TableSurface>
      <Table {...props} />
    </TableSurface>
  );
}

function Table({ phase, limitMs, onFinish, onCancel }: RecordingViewProps) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const recording = phase === 'recording';
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!recording) return;
    const start = Date.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(Date.now() - start), 250);
    return () => clearInterval(timer);
  }, [recording]);
  return (
    <View
      style={{
        flex: 1,
        gap: spacing.md,
        paddingTop: top + spacing.lg,
        paddingHorizontal: spacing.gutter,
        paddingBottom: spacing.lg + bottom,
        backgroundColor: colors.paper,
      }}
    >
      <StatusBar barStyle="light-content" />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        style={{
          flexGrow: 1,
          flexShrink: 1,
          minHeight: 120,
          maxHeight: 320,
          marginTop: 'auto',
          marginHorizontal: -spacing.gutter,
          overflow: 'hidden',
        }}
      >
        <DeskScene name="recording" />
      </View>
      {recording ? (
        <View style={{ alignItems: 'center', marginBottom: 'auto' }}>
          <ProText
            variant="figure"
            accessibilityRole="timer"
            accessibilityLabel={spokenDuration(elapsed)}
          >
            {duration(elapsed)}
          </ProText>
          <RecordingWave active={recording} />
          <ProText align="center" accessibilityLiveRegion="polite">
            Enregistrement en cours
          </ProText>
          <ProText variant="caption" color="inkMuted" align="center">
            {`${spokenDuration(limitMs)} au plus`}
          </ProText>
        </View>
      ) : (
        <View style={{ marginBottom: 'auto' }}>
          <Loading
            label={phase === 'permission' ? 'Ouverture du micro' : 'Préparation de votre audio'}
          />
        </View>
      )}
      <View style={{ gap: spacing.sm }}>
        <Button label="Arrêter" disabled={!recording} onPress={onFinish} />
        <Button
          variant="outline"
          label="Effacer"
          disabled={phase === 'finishing'}
          onPress={onCancel}
        />
      </View>
    </View>
  );
}
