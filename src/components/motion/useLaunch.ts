import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { createLaunchClock, LAUNCH_MS } from './launch';
import { useReducedMotion } from './useReducedMotion';

const clock = createLaunchClock();

export interface Launch {
  /** Temps de l'ouverture, de 0 à `LAUNCH_MS`. */
  time: Animated.Value;
  /** Faux dès que l'ouverture est finie, ou si les animations sont réduites. */
  moving: boolean;
}

/** L'ouverture ne retarde rien : elle accompagne les écrans, sans jamais les attendre. */
export function useLaunch(): Launch {
  const reduced = useReducedMotion();
  const [time] = useState(() => new Animated.Value(clock.elapsed(Date.now())));
  const [moving, setMoving] = useState(() => clock.elapsed(Date.now()) < LAUNCH_MS);
  useEffect(() => {
    if (!moving || reduced === null) return;
    if (reduced) {
      setMoving(false);
      return;
    }
    const from = clock.start(Date.now());
    time.setValue(from);
    const animation = Animated.timing(time, {
      toValue: LAUNCH_MS,
      duration: LAUNCH_MS - from,
      easing: Easing.linear,
      // Le tracé du logo ne peut pas être confié au moteur natif.
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished) setMoving(false);
    });
    return () => animation.stop();
  }, [moving, reduced, time]);
  return { time, moving };
}
