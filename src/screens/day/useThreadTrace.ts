import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from '../../components/motion/useReducedMotion';
import { markTraced, shouldTrace, traceMs } from './threadMotion';

/**
 * Le fil se trace de la première séance à la prochaine. Rend `undefined` quand il est complet,
 * si les animations sont réduites, ou dans le doute sur ce réglage.
 */
export function useThreadTrace(currentId: number | undefined, current: number) {
  const reduced = useReducedMotion();
  const [trace, setTrace] = useState<Animated.Value | undefined>(() =>
    reduced === false && current >= 0 && shouldTrace(currentId) ? new Animated.Value(0) : undefined,
  );
  useEffect(() => markTraced(currentId), [currentId]);
  useEffect(() => {
    if (!trace) return;
    if (reduced) {
      setTrace(undefined);
      return;
    }
    const animation = Animated.timing(trace, {
      toValue: 1,
      duration: traceMs(current),
      easing: Easing.inOut(Easing.quad),
      // Le tracé de l'onde ne peut pas être confié au moteur natif.
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) setTrace(undefined);
    });
    return () => animation.stop();
  }, [trace, reduced]);
  // Une autre séance devient la prochaine pendant le tracé : le fil s'affiche complet.
  useEffect(() => () => setTrace(undefined), [currentId]);
  return trace;
}
