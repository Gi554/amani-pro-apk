export type ProfileRole = 'PROFESSIONAL' | 'VOLUNTEER';

/** Même forme que celle du service. */
export interface Profile {
  bio: string;
  specialty: string;
  languages: readonly string[];
  country: string;
  years_of_experience: number;
}

export interface ProfileDraft {
  bio: string;
  specialty: string;
  languages: string;
  country: string;
  years: string;
}

export type ProfileField = keyof ProfileDraft;

export const draftOf = (profile: Profile): ProfileDraft => ({
  bio: profile.bio,
  specialty: profile.specialty,
  languages: profile.languages.join(', '),
  country: profile.country,
  years: profile.years_of_experience ? `${profile.years_of_experience}` : '',
});

export const listLanguages = (text: string): string[] => [
  ...new Set(
    text
      .split(',')
      .map((language) => language.trim())
      .filter(Boolean),
  ),
];

export const MIN_BIO = 30;

/**
 * Mêmes règles que le service, champ par champ. Un champ laissé tel quel n'est jamais refusé :
 * un ancien profil incomplet peut être corrigé petit à petit.
 */
export function checkProfile(
  base: Profile,
  draft: ProfileDraft,
  role: ProfileRole,
): { profile: Profile } | { problems: ProfileField[] } {
  const initial = draftOf(base);
  const problems: ProfileField[] = [];
  const check = (field: ProfileField, valid: boolean) => {
    if (draft[field].trim() !== initial[field].trim() && !valid) problems.push(field);
  };
  const bio = draft.bio.trim();
  const country = draft.country.trim();
  const specialty = draft.specialty.trim();
  const languages = listLanguages(draft.languages);
  const years = /^\d{1,2}$/.test(draft.years.trim()) ? Number(draft.years) : 0;
  check('bio', Array.from(bio).length >= MIN_BIO);
  check('country', !!country && country.length <= 100);
  check('languages', languages.length > 0);
  if (role === 'PROFESSIONAL') {
    check('specialty', !!specialty && specialty.length <= 255);
    check('years', years >= 1);
  }
  if (problems.length) return { problems };
  const own = role === 'PROFESSIONAL';
  return {
    profile: {
      bio,
      country,
      languages,
      specialty: own ? specialty : base.specialty,
      years_of_experience:
        own && draft.years.trim() !== initial.years ? years : base.years_of_experience,
    },
  };
}

export const sameProfile = (a: Profile, b: Profile): boolean =>
  a.bio.trim() === b.bio.trim() &&
  a.specialty.trim() === b.specialty.trim() &&
  a.country.trim() === b.country.trim() &&
  a.years_of_experience === b.years_of_experience &&
  listLanguages(a.languages.join(',')).join() === listLanguages(b.languages.join(',')).join();

export const experience = (years: number): string =>
  years > 0 ? `${years} ${years > 1 ? 'ans' : 'an'}` : '';
