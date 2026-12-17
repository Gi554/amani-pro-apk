import type { SignUpField, SignUpStep } from './signUpRules';

interface Problem {
  message: string;
  /** Étape à rouvrir pour corriger. Par défaut, la dernière. */
  step?: SignUpStep;
  /** Champ concerné, quand il est connu. */
  field?: SignUpField;
}

/** Codes levés à l'envoi du dossier. Aucun message du serveur n'est affiché. */
const problems = {
  phone: { message: 'Vérifiez le numéro et son indicatif.', field: 'phone' },
  email: { message: 'Saisissez une adresse e-mail valide.', field: 'email' },
  password: {
    message: 'Choisissez au moins 8 caractères, sans espace au début ni à la fin.',
    field: 'password',
  },
  mismatch: { message: 'Les deux mots de passe sont différents.', field: 'confirmation' },
  existing: {
    message: 'Vérifiez cette adresse. Si vous avez déjà un compte, connectez-vous.',
    field: 'email',
  },
  name: { message: 'Vérifiez votre prénom et votre nom.', step: 'identity' },
  gender: { message: 'Choisissez une réponse.', step: 'identity', field: 'gender' },
  location: { message: 'Vérifiez le pays, le fuseau horaire et les langues.', step: 'identity' },
  bio: { message: 'Écrivez au moins 30 caractères.', step: 'practice', field: 'bio' },
  experience: { message: 'Vérifiez votre spécialité et vos années d’expérience.', step: 'practice' },
  commitment: { message: 'Vérifiez votre motivation et vos disponibilités.', step: 'practice' },
  'required-document': {
    message: 'Ajoutez un diplôme ou une attestation.',
    step: 'document',
    field: 'document',
  },
  document: {
    message: 'Ce document n’a pas été accepté. Vérifiez son format et sa taille.',
    step: 'document',
    field: 'document',
  },
  registration: { message: 'Le dossier n’a pas été accepté. Vérifiez vos réponses, étape par étape.' },
  denied: { message: 'L’inscription n’est pas autorisée pour le moment.' },
  limited: { message: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.' },
  offline: { message: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.' },
  timeout: { message: 'La réponse met trop de temps à arriver. Réessayez dans un instant.' },
  unavailable: { message: 'Le service ne répond pas. Réessayez dans un instant.' },
} as const satisfies Record<string, Problem>;

export type SignUpError = keyof typeof problems;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toSignUpError = (reason: unknown): SignUpError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(problems, reason)
    ? (reason as SignUpError)
    : 'unavailable';
};

export const signUpProblem = (error: SignUpError): Problem => problems[error];
