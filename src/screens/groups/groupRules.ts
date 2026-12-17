/** Mêmes formes que celles du service. */
export interface Group {
  id: number;
  /** Conversation du groupe. Absente : la discussion ne s'ouvre pas. */
  channel?: string;
  title: string;
  schedule: string;
  languages: string;
  capacity: number;
  /** Séance en cours. */
  live: boolean;
  archived: boolean;
  /** Comptes des participants, sans l'animateur. */
  members: readonly number[];
}

/** Personne suivie que l'on peut inviter. `label` est son pseudonyme. */
export interface GroupContact {
  user: number;
  label: string;
}

export interface GroupMessage {
  mine?: boolean;
  id: string;
  time: number;
  /** « Vous », un pseudonyme, ou « Participant ». */
  author: string;
  text: string;
}

export interface Groups {
  rows: readonly Group[];
  contacts: readonly GroupContact[];
  /** Discussion ouverte. */
  thread?: { id: number; messages: readonly GroupMessage[] };
}

export type GroupAction =
  | { action: 'start' | 'end'; id: number }
  | { action: 'add' | 'remove'; id: number; user: number };

export interface NewGroup {
  action: 'create';
  title: string;
  schedule: string;
  languages: string;
  capacity: number;
}

/** Séances en cours d'abord, puis les groupes ouverts. Les archives à part. */
export function sortGroups(rows: readonly Group[]): { open: Group[]; archived: Group[] } {
  const open = rows.filter((row) => !row.archived);
  return {
    open: [...open.filter((row) => row.live), ...open.filter((row) => !row.live)],
    archived: rows.filter((row) => row.archived),
  };
}

export interface Member extends GroupContact {
  /** Faux si le suivi n'est plus actif : le service ne sait alors plus nommer ni retirer ce compte. */
  known: boolean;
}

export const membersOf = (group: Group, contacts: readonly GroupContact[]): Member[] =>
  group.members.map((user) => {
    const contact = contacts.find((item) => item.user === user);
    return contact ? { ...contact, known: true } : { user, label: 'Participant', known: false };
  });

/** Personnes suivies qui ne sont pas déjà dans le groupe. */
export const invitable = (group: Group, contacts: readonly GroupContact[]): GroupContact[] =>
  contacts.filter((contact) => !group.members.includes(contact.user));

export const isFull = (group: Group): boolean => group.members.length >= group.capacity;

/** Écrire n'a de sens que pendant une séance, avec quelqu'un pour lire. */
export const canWrite = (group: Group): boolean =>
  group.live && !group.archived && group.members.length > 0;

export interface GroupDraft {
  title: string;
  schedule: string;
  languages: string;
  capacity: string;
}

/** Au-delà, un groupe de parole ne laisse plus à chacun le temps de parler. */
export const MAX_CAPACITY = 30;

export function checkGroup(
  draft: GroupDraft,
): { group: NewGroup } | { problems: ('title' | 'capacity')[] } {
  const title = draft.title.trim();
  const size = /^\d{1,3}$/.test(draft.capacity.trim()) ? Number(draft.capacity) : 0;
  const problems: ('title' | 'capacity')[] = [];
  if (!title) problems.push('title');
  if (size < 2 || size > MAX_CAPACITY) problems.push('capacity');
  if (problems.length) return { problems };
  return {
    group: {
      action: 'create',
      title,
      schedule: draft.schedule.trim(),
      languages: draft.languages.trim(),
      capacity: size,
    },
  };
}
