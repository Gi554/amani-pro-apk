import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StatusBar, useWindowDimensions, View } from 'react-native';
import { AmaniMark, ProText, WovenYear } from '../../components';
import { useReducedMotion } from '../../components/motion/useReducedMotion';
import { isNewYear, spacing, TableSurface, useTheme } from '../../theme';

const WEAVE_MS = 2100;
/** Le temps de lire la phrase, une fois le pagne terminé. */
const HOLD_MS = 1500;
const MESSAGE = 'Une année tissée avec celles et ceux que vous accompagnez.';

export interface Opening2027Props {
  /** Appelé une seule fois : à la fin, ou dès que la personne touche l'écran. */
  onFinish: () => void;
  /** À ne fournir que dans un aperçu. */
  now?: Date;
}

/**
 * Ouverture de l'édition 2027 : le pagne se tisse rang par rang. À montrer une seule fois par
 * téléphone, jamais devant une alerte ou un appel. Se passe d'un toucher.
 */
export function Opening2027({ onFinish, now = new Date() }: Opening2027Props) {
  return (
    <TableSurface>
      <Scene onFinish={onFinish} title={isNewYear(now) ? 'Bonne année' : 'Amani Pro'} />
    </TableSurface>
  );
}

function Scene({ onFinish, title }: { onFinish: () => void; title: string }) {
  const { colors, season } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const latest = useRef(onFinish);
  const done = useRef(false);
  useEffect(() => {
    latest.current = onFinish;
  }, [onFinish]);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    latest.current();
  }, []);

  useEffect(() => {
    // La tenue est terminée : rien à montrer.
    if (!season) {
      finish();
      return;
    }
    if (reduced === null) return;
    if (reduced) progress.setValue(1);
    const animation = Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: reduced ? 0 : WEAVE_MS,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
      Animated.delay(HOLD_MS),
    ]);
    animation.start(({ finished }) => {
      if (finished) finish();
    });
    return () => animation.stop();
  }, [finish, progress, reduced, season]);

  if (!season) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${MESSAGE}`}
      accessibilityHint="Passe l’ouverture"
      onPress={finish}
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <StatusBar barStyle="light-content" />
      <WovenYear progress={progress} width={width} maxHeight={height * 0.6} />
      <View style={{ gap: spacing.xs, padding: spacing.gutter }}>
        <AmaniMark />
        <ProText variant="title">{title}</ProText>
        <ProText variant="reading" color="inkMuted">
          {MESSAGE}
        </ProText>
      </View>
    </Pressable>
  );
}
