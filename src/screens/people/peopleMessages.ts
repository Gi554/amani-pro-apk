import type { Decision, PeopleDone, Role } from './peopleRules';

/** Codes levés par les liens et les dossiers. Aucun message du serveur n'est affiché. */
const errors = {
  'link-changed': 'Cette demande a changé entre-temps. Relisez la liste avant de décider.',
  'no-conversation': 'Aucune conversation privée ouverte avec cette personne. Actualisez le dossier pour continuer.',
  'chat-access': 'La conversation n’est plus accessible. Actualisez le dossier.',
  'link-check': 'La décision n’est pas confirmée. Relisez la liste avant de recommencer.',
  'close-refused': 'Le suivi n’a pas pu être arrêté. Vérifiez les rendez-vous en cours et actualisez la liste.',
  'link-busy': 'Un rendez-vous est encore ouvert. Terminez-le ou annulez-le avant d’arrêter le suivi.',
  access: 'Vous n’avez plus accès à ce dossier. Le suivi ou le partage a pu prendre fin.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type PeopleError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toPeopleError = (reason: unknown): PeopleError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as PeopleError)
    : 'unavailable';
};

export const peopleErrorMessage = (error: PeopleError): string => errors[error];

/** Après ces erreurs, la décision affichée n'est plus sûre : relire avant toute action. */
export const mustReread = (error: PeopleError | undefined): boolean =>
  error === 'link-changed' || error === 'link-check';

/** Un référent accompagne des personnes, pas des patients. */
export const peopleWords = {
  PROFESSIONAL: {
    title: 'Patients',
    followed: 'Patients suivis',
    none: 'Aucun patient suivi sur cette page.',
  },
  VOLUNTEER: {
    title: 'Personnes',
    followed: 'Personnes accompagnées',
    none: 'Aucune personne accompagnée sur cette page.',
  },
} as const satisfies Record<Role, unknown>;

export const decisionText = {
  accept: {
    label: 'Accepter la demande',
    title: 'Accepter cette demande ?',
    message:
      'Vous pourrez échanger des messages et tenir des rendez-vous. Cette personne choisit elle-même ce qu’elle partage de son suivi.',
    confirm: 'Oui, accepter',
  },
  reject: {
    label: 'Refuser',
    title: 'Refuser cette demande ?',
    message: 'La demande sera fermée. Cette personne pourra en envoyer une autre plus tard.',
    confirm: 'Oui, refuser',
  },
} as const satisfies Record<Decision, unknown>;

export const doneMessage = (done: PeopleDone): string =>
  ({
    accept: 'Demande acceptée.',
    reject: 'Demande refusée.',
    close: 'Suivi arrêté. Vous n’avez plus accès à ce dossier.',
  })[done];
