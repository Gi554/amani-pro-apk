import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from './useReducedMotion';

/**
 * Valeur qui va une seule fois de 0 à 1 à l'arrivée du dessin. La pose finale est à 1.
 * Dans le doute sur le réglage du téléphone, le dessin s'affiche directement terminé.
 */
export function useArrival(duration: number): Animated.Value {
  const reduced = useReducedMotion();
  const [moves] = useState(() => reduced === false);
  const [progress] = useState(() => new Animated.Value(moves ? 0 : 1));
  useEffect(() => {
    if (!moves) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => {
      animation.stop();
      progress.setValue(1);
    };
  }, [duration, moves, progress]);
  return progress;
}
