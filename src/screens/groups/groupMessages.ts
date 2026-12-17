import type { GroupAction } from './groupRules';

/** Codes levés par les groupes. Aucun message du serveur n'est affiché. */
const errors = {
  'group-check': 'Ce groupe a peut-être changé. Relisez la liste avant de continuer.',
  'group-input': 'Le groupe n’a pas été créé. Vérifiez le nom et le nombre de places.',
  'group-message-check': 'La réponse n’est pas arrivée. Vérifiez la discussion avant de renvoyer.',
  'chat-access': 'Cette discussion n’est plus accessible avec ce compte.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type GroupError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toGroupError = (reason: unknown): GroupError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as GroupError)
    : 'unavailable';
};

export const groupErrorMessage = (error: GroupError): string => errors[error];

export const people = (count: number): string =>
  count === 0 ? 'Aucun participant' : count === 1 ? '1 participant' : `${count} participants`;

/** Ce qui va se passer, et pour qui. */
export function confirmText(
  action: GroupAction['action'],
  label: string,
): { title: string; message: string; confirm: string } {
  switch (action) {
    case 'start':
      return {
        title: 'Ouvrir la séance ?',
        message: 'Tous les participants seront prévenus que le groupe commence maintenant.',
        confirm: 'Oui, ouvrir',
      };
    case 'end':
      return {
        title: 'Terminer la séance ?',
        message: 'Vous ne pourrez plus écrire au groupe avant la prochaine séance.',
        confirm: 'Oui, terminer',
      };
    case 'add':
      return {
        title: `Ajouter ${label} ?`,
        message:
          'Cette personne verra les autres participants et pourra lire tous les messages déjà échangés. Demandez-lui son accord avant.',
        confirm: 'Oui, ajouter',
      };
    case 'remove':
      return {
        title: `Retirer ${label} ?`,
        message: 'Cette personne n’aura plus accès à la discussion du groupe.',
        confirm: 'Oui, retirer',
      };
  }
}
