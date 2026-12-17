import type { AgendaDone, MeetingStep, Role } from './agendaRules';

/** Codes levés par l'agenda. Aucun message du serveur n'est affiché. */
const errors = {
  'agenda-conflict': 'L’agenda a changé entre-temps. Relisez-le avant de continuer.',
  'agenda-unknown':
    'Le résultat n’est pas confirmé. Relisez l’agenda avant de recommencer, pour ne pas faire deux fois la même action.',
  'reload-agenda': 'La modification est enregistrée, mais la liste n’a pas pu être relue.',
  overlap: 'Un créneau existe déjà sur cette période. Choisissez une autre heure.',
  interval: 'Vérifiez le jour, l’heure et la durée.',
  'room-denied': 'La salle n’est pas accessible. Vérifiez le statut et le paiement de la séance.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type AgendaError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toAgendaError = (reason: unknown): AgendaError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as AgendaError)
    : 'unavailable';
};

export const agendaErrorMessage = (error: AgendaError): string => errors[error];

/** Après ces erreurs, l'état affiché n'est plus sûr : plus aucune action avant une relecture. */
export const mustReload = (error: AgendaError | undefined): boolean =>
  error === 'agenda-conflict' || error === 'agenda-unknown' || error === 'reload-agenda';

const words = {
  PROFESSIONAL: { one: 'la séance', person: 'Le patient', told: 'prévenu', free: 'séance' },
  VOLUNTEER: { one: 'l’entretien', person: 'La personne', told: 'prévenue', free: 'entretien' },
} as const;

export const stepLabel = (step: MeetingStep, role: Role): string =>
  ({
    confirm: 'Confirmer le rendez-vous',
    start: `Démarrer ${words[role].one}`,
    complete: `Clôturer ${words[role].one}`,
    move: 'Déplacer',
    cancel: 'Annuler le rendez-vous',
  })[step];

/** Conséquences dites avant la validation. */
export function consequence(step: MeetingStep, role: Role): string {
  const { one, person, told } = words[role];
  const One = `${one.charAt(0).toUpperCase()}${one.slice(1)}`;
  const link = 'Sa demande de suivi sera acceptée si elle est en attente.';
  return {
    confirm: `${person} sera ${told}. ${link}`,
    start: `Le début sera enregistré. ${link} Aucun appel ne sera lancé.`,
    complete: `${One} sera ${role === 'VOLUNTEER' ? 'enregistré comme terminé' : 'enregistrée comme terminée'}.`,
    move: `Le nouvel horaire sera confirmé et ${person.charAt(0).toLowerCase()}${person.slice(1)} sera ${told}. ${link}`,
    cancel: `${person} sera ${told} de l’annulation.`,
  }[step];
}

export const doneMessage = (done: AgendaDone, role: Role): string =>
  ({
    confirm: 'Rendez-vous confirmé.',
    cancel: 'Rendez-vous annulé.',
    start: role === 'VOLUNTEER' ? 'Entretien démarré.' : 'Séance démarrée.',
    complete: role === 'VOLUNTEER' ? 'Entretien clôturé.' : 'Séance clôturée.',
    reschedule: 'Rendez-vous déplacé.',
    create: 'Créneau publié.',
    edit: 'Créneau modifié.',
    remove: 'Créneau retiré.',
  })[done];
