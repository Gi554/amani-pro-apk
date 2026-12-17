import type { Media, RoomPhase } from './roomRules';

/** Sans pseudonyme, l'écran reste neutre. */
export const personName = (name?: string): string => name?.trim() || 'Personne suivie';

export const mediaLabel = { audio: 'Appel audio', video: 'Appel vidéo' } as const satisfies Record<
  Media,
  string
>;

export const phaseLabel = {
  ready: 'Micro et caméra coupés',
  calling: 'Appel en cours',
  answered: 'Connexion en cours',
  connected: 'En séance',
  unstable: 'Connexion instable',
  paused: 'Appel interrompu',
  closing: 'Fin de la séance en cours',
  finished: 'Séance terminée',
  ended: 'Appel terminé',
  failed: 'Connexion impossible',
  unknown: 'Fin non confirmée',
} as const satisfies Record<RoomPhase, string>;

/** Pages affichées hors de la salle. */
export const outside = {
  paused: {
    title: 'L’appel est interrompu',
    message: 'La séance reste ouverte. À votre retour, votre micro et votre caméra seront coupés.',
  },
  finished: {
    title: 'Séance terminée',
    message: 'La fin de la séance est enregistrée.',
  },
  ended: {
    title: 'L’appel est terminé',
    message: 'Vérifiez dans l’agenda si la séance est close.',
  },
  failed: {
    title: 'Connexion impossible',
    message: 'L’appel n’a pas pu s’établir. Vérifiez le rendez-vous avant de rappeler.',
  },
  unknown: {
    title: 'Fin non confirmée',
    message: 'La séance est peut-être encore ouverte. Vérifiez-la dans l’agenda.',
  },
} as const;

/** Ce qui bloque sans mettre fin à l'appel. */
export const problems = {
  permission: 'Micro ou caméra indisponible. Vérifiez les autorisations du téléphone.',
  offline: 'La connexion n’est pas revenue. Réessayez dans un instant.',
  answer: 'La réponse n’est pas passée. L’appel a peut-être pris fin.',
} as const;

export type RoomProblem = keyof typeof problems;
