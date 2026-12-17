import type { TimelineStep } from '../../components';

export type ApplicationRole = 'PROFESSIONAL' | 'VOLUNTEER';
export type ApplicationStatus = 'pending' | 'interview' | 'rejected' | 'approved' | 'unknown';
export interface ReceivedDocument {
  id: number;
  title: string;
}

/** L'entretien n'apparaît que pour un référent, ou quand le dossier y est déjà. */
export function applicationSteps(
  role: ApplicationRole,
  status: 'pending' | 'interview',
): TimelineStep[] {
  const interview = status === 'interview';
  const steps: TimelineStep[] = [
    { label: 'E-mail confirmé', state: 'done' },
    { label: 'Dossier reçu', state: 'done' },
    interview
      ? { label: 'Dossier lu', state: 'done' }
      : { label: 'Dossier en cours de lecture', state: 'current' },
  ];
  if (interview || role === 'VOLUNTEER') {
    steps.push({
      label: 'Entretien avec l’équipe Amani',
      detail: interview ? 'Consultez vos e-mails pour les modalités.' : undefined,
      state: interview ? 'current' : 'next',
    });
  }
  return [...steps, { label: 'Compte ouvert', state: 'next' }];
}

export const countDocuments = (documents: readonly ReceivedDocument[] | null): string => {
  if (!documents) return 'Liste indisponible';
  if (!documents.length) return 'Aucun document';
  return documents.length === 1 ? '1 document reçu' : `${documents.length} documents reçus`;
};

const normal = (title: string): string => title.normalize('NFC').trim().replace(/ +/g, ' ');

/** Mêmes règles que l'envoi. Le service les revérifie. */
export function titleProblem(
  title: string,
  documents: readonly ReceivedDocument[],
): string | undefined {
  const name = normal(title);
  if (name.length < 2 || name.length > 100) return 'Donnez un nom de 2 à 100 caractères.';
  if (!/^[\p{L}\p{M}\p{N} ’'(),_-]+$/u.test(name)) {
    return 'Utilisez des lettres et des chiffres, sans point ni lien.';
  }
  if (documents.some((item) => normal(item.title).toLowerCase() === name.toLowerCase())) {
    return 'Un document porte déjà ce nom. Choisissez-en un autre.';
  }
  return undefined;
}
