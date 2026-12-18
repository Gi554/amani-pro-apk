/** Durée de l'ouverture, en millisecondes. Courte : on ouvre Amani Pro plusieurs fois par jour. */
export const LAUNCH_MS = 1300;

export interface LaunchClock {
  /** Temps écoulé, de 0 à `LAUNCH_MS`. Zéro tant que rien n'a commencé. */
  elapsed: (now: number) => number;
  /** Lance l'ouverture au premier appel, puis rend seulement le temps écoulé. */
  start: (now: number) => number;
}

/**
 * Une seule ouverture par lancement de l'application. L'heure de départ est partagée : quand
 * l'écran change avant la fin, le suivant reprend le dessin où il en est au lieu de recommencer.
 */
export function createLaunchClock(): LaunchClock {
  let startedAt: number | undefined;
  const elapsed = (now: number): number =>
    startedAt === undefined ? 0 : Math.min(LAUNCH_MS, Math.max(0, now - startedAt));
  return {
    elapsed,
    start(now) {
      startedAt ??= now;
      return elapsed(now);
    },
  };
}
