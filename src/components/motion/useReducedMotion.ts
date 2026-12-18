import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Dernière valeur connue, pour que les écrans suivants la lisent dès leur première image. */
let known: boolean | null = null;

/** `null` tant que le réglage du téléphone n'est pas connu. */
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(known);

  useEffect(() => {
    let mounted = true;
    const update = (value: boolean) => {
      known = value;
      if (mounted) setReduced(value);
    };
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(false));
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
