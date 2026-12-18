import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from './useReducedMotion';

/**
 * Valeur qui va de 0 à 1 en boucle, à vitesse constante. Le dessin doit être complet à 0 et
 * identique à 1 : c'est sa pose de repos, gardée si les animations sont réduites.
 */
export function useCycle(duration: number, active = true): Animated.Value {
  const reduced = useReducedMotion();
  const [cycle] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active || reduced !== false) return;
    const animation = Animated.loop(
      Animated.timing(cycle, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
      cycle.setValue(0);
    };
  }, [active, cycle, duration, reduced]);
  return cycle;
}
