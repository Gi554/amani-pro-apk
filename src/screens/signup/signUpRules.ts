import type { Registration } from '../../services/registration';

export type SignUpRole = Registration['role'];
/** Le document reste chez l'appelant : l'écran n'en reçoit que le nom, le type et la taille. */
export type SignUpValues = Omit<Registration, 'role' | 'document'>;
export type SignUpField = keyof SignUpValues | 'document';
export type SignUpProblems = Partial<Record<SignUpField, string>>;

export const signUpSteps = ['identity', 'practice', 'document', 'account'] as const;
export type SignUpStep = (typeof signUpSteps)[number];

export const emptySignUp = (timezone: string): SignUpValues => ({
  email: '',
  password: '',
  confirmation: '',
  firstName: '',
  lastName: '',
  phone: '',
  gender: '',
  bio: '',
  languages: '',
  country: '',
  timezone,
  specialty: '',
  years: '',
  motivation: '',
  availability: '',
  title: '',
});

const length = (value: string): number => Array.from(value.trim()).length;
const isName = (value: string): boolean => length(value) >= 2 && length(value) <= 150;
const LONG_TEXT = 'Écrivez au moins 30 caractères.';

/**
 * Mêmes règles que `prepareRegistration`, étape par étape et champ par champ.
 * Le service garde le dernier mot.
 */
export function signUpProblems(
  step: SignUpStep,
  role: SignUpRole,
  values: SignUpValues,
  hasDocument: boolean,
): SignUpProblems {
  const problems: SignUpProblems = {};
  const check = (valid: boolean, field: SignUpField, message: string) => {
    if (!valid) problems[field] = message;
  };
  if (step === 'identity') {
    check(isName(values.firstName), 'firstName', 'Indiquez votre prénom, 2 caractères au minimum.');
    check(isName(values.lastName), 'lastName', 'Indiquez votre nom, 2 caractères au minimum.');
    check(!!values.gender, 'gender', 'Choisissez une réponse.');
    check(!!values.country.trim(), 'country', 'Indiquez votre pays.');
    check(!!values.timezone.trim(), 'timezone', 'Indiquez votre fuseau horaire.');
  }
  if (step === 'practice') {
    if (role === 'PROFESSIONAL') {
      check(!!values.specialty.trim(), 'specialty', 'Indiquez votre spécialité.');
      const years = Number(values.years);
      check(
        /^\d+$/.test(values.years) && Number.isSafeInteger(years) && years >= 1,
        'years',
        'Indiquez un nombre, 1 au minimum.',
      );
    } else {
      check(length(values.motivation) >= 30, 'motivation', LONG_TEXT);
      check(!!values.availability.trim(), 'availability', 'Indiquez vos disponibilités.');
    }
    check(
      values.languages.split(',').some((language) => !!language.trim()),
      'languages',
      'Choisissez au moins une langue.',
    );
    check(length(values.bio) >= 30, 'bio', LONG_TEXT);
  }
  if (step === 'document') {
    check(hasDocument || role === 'VOLUNTEER', 'document', 'Ajoutez un diplôme ou une attestation.');
  }
  if (step === 'account') {
    check(
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email.trim()),
      'email',
      'Saisissez une adresse e-mail valide.',
    );
    check(
      /^\+?\d{9,15}$/.test(values.phone.replace(/[ ().-]/g, '')),
      'phone',
      'Vérifiez le numéro et son indicatif, de 9 à 15 chiffres.',
    );
    check(
      values.password === values.password.trim() && Array.from(values.password).length >= 8,
      'password',
      'Choisissez au moins 8 caractères, sans espace au début ni à la fin.',
    );
    check(
      values.password === values.confirmation,
      'confirmation',
      'Les deux mots de passe sont différents.',
    );
  }
  return problems;
}
