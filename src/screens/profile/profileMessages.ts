import type { ProfileField } from './profileRules';

/** Codes levés par l'enregistrement. Aucun message du serveur n'est affiché. */
const errors = {
  conflict: 'Votre profil a changé entre-temps. Vérifiez-le avant de le modifier.',
  'bad-profile': 'Le serveur a refusé ces informations. Relisez-les, puis réessayez.',
  unchanged: 'Rien n’a changé.',
  denied: 'Cette modification n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Vérifiez votre profil.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ProfileError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toProfileError = (reason: unknown): ProfileError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  if (['bio', 'country', 'languages', 'experience'].includes(String(reason))) return 'bad-profile';
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as ProfileError)
    : 'unavailable';
};

export const profileErrorMessage = (error: ProfileError): string => errors[error];

export const fieldProblem: Record<ProfileField, string> = {
  bio: 'Écrivez au moins 30 caractères.',
  specialty: 'Indiquez votre spécialité.',
  languages: 'Choisissez au moins une langue.',
  country: 'Indiquez votre pays.',
  years: 'Indiquez un nombre d’années, 1 au minimum.',
};
