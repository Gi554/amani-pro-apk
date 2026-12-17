/**
 * Langues proposées aux professionnels et aux référents. Liste unique, la même que sur le site :
 * n'en ajouter une que lorsque Amani la propose aussi aux patients.
 * Le serveur enregistre ces noms en minuscules.
 */
export const languages = ['français', 'anglais', 'fon', 'wolof', 'swahili'] as const;

/** Écritures déjà présentes dans d'anciens profils. */
const aliases: Record<string, (typeof languages)[number]> = {
  fr: 'français',
  francais: 'français',
  en: 'anglais',
  english: 'anglais',
  fongbe: 'fon',
  fongbé: 'fon',
  kiswahili: 'swahili',
};

const key = (language: string): string => {
  const clean = language.normalize('NFC').trim().toLocaleLowerCase('fr');
  return Object.hasOwn(aliases, clean) ? aliases[clean]! : clean;
};

/** « fr » et « français » s'affichent « Français ». Une langue inconnue garde son nom. */
export const languageName = (language: string): string => {
  const name = key(language);
  return name.charAt(0).toLocaleUpperCase('fr') + name.slice(1);
};

export const splitLanguages = (text: string): string[] =>
  text
    .split(',')
    .map((language) => language.trim())
    .filter(Boolean);

/** « Français, Fon », sans doublon. */
export const languageList = (values: readonly string[]): string =>
  [...new Set(values.filter((value) => value.trim()).map(languageName))].join(', ');

export const hasLanguage = (values: readonly string[], language: string): boolean =>
  values.some((value) => key(value) === key(language));

/**
 * La liste, suivie des langues déjà enregistrées qui n'y sont pas. Elles restent visibles
 * pour ne pas disparaître d'un profil sans que la personne l'ait décidé.
 */
export const languageOptions = (values: readonly string[]): string[] => [
  ...languages,
  ...new Set(values.map(key).filter((value) => value && !hasLanguage(languages, value))),
];

/** Retire toutes les écritures d'une langue, ou l'ajoute. Les autres valeurs ne changent pas. */
export const toggleLanguage = (values: readonly string[], language: string): string[] =>
  hasLanguage(values, language)
    ? values.filter((value) => key(value) !== key(language))
    : [...values, key(language)];
