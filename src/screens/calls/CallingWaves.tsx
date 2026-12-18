import type { ReactNode } from 'react';
import { Animated, View } from 'react-native';
import { useCycle } from '../../components/motion/useCycle';
import { spacing } from '../../theme';
import { Wave } from './Wave';

/** Une sonnerie calme : moins d'un battement par seconde, jamais de clignotement. */
const CYCLE_MS = 1800;
const STEPS = [0, 0.45, 0.55, 1];

/** Deux ondes partent de la personne qui appelle. Décoratif : l'appel est annoncé en toutes lettres. */
export function CallingWaves({ active, children }: { active: boolean; children: ReactNode }) {
  const cycle = useCycle(CYCLE_MS, active);
  const opacity = cycle.interpolate({ inputRange: STEPS, outputRange: [1, 0.25, 0.25, 1] });
  const travel = (distance: number) => ({
    opacity,
    transform: [
      {
        translateX: cycle.interpolate({ inputRange: STEPS, outputRange: [0, distance, distance, 0] }),
      },
    ],
  });
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
    >
      <Animated.View style={travel(-10)}>
        <Wave width={64} />
      </Animated.View>
      {children}
      <Animated.View style={travel(10)}>
        <Wave width={64} />
      </Animated.View>
    </View>
  );
}
