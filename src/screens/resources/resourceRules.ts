export type ResourceKind = 'VIDEO' | 'AUDIO' | 'PODCAST' | 'DOCUMENT' | 'IMAGE';

/** Même forme que celle du service. */
export interface Resource {
  id: number;
  title: string;
  description: string;
  kind: string;
  published: boolean;
  /** Faux : archivée. */
  active: boolean;
  /** Dernière modification, en texte ISO. */
  stamp: string;
  /** Site d'une vidéo externe. Absent pour un fichier. */
  linkHost?: string;
}

export type ResourceStatus = 'draft' | 'published' | 'archived';

export const statusOf = ({ active, published }: Pick<Resource, 'active' | 'published'>) =>
  !active ? 'archived' : published ? 'published' : 'draft';

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr');

/** Les plus récentes d'abord. La recherche ignore les accents et l'ordre des mots. */
export function findResources(
  rows: readonly Resource[],
  status: ResourceStatus,
  query: string,
): Resource[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return rows
    .filter((row) => statusOf(row) === status)
    .filter((row) => {
      const text = plain(`${row.title} ${row.description}`);
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => Date.parse(b.stamp) - Date.parse(a.stamp));
}

/** Ce que la personne a choisi et qui n'est pas encore envoyé. */
export type ResourceContent =
  | { type: 'file'; name: string; mime: string; size: number }
  | { type: 'voice'; durationMs: number };

export interface ResourceDraft {
  title: string;
  description: string;
  /** Adresse d'une vidéo externe. Ignorée s'il y a un fichier. */
  link: string;
}

export const emptyDraft: ResourceDraft = { title: '', description: '', link: '' };

const families: Record<ResourceKind, readonly string[]> = {
  VIDEO: ['video/'],
  AUDIO: ['audio/'],
  PODCAST: ['audio/'],
  DOCUMENT: ['application/pdf', 'text/plain'],
  IMAGE: ['image/'],
};

/** Le fichier choisi va-t-il avec le format annoncé ? */
export const fits = (kind: ResourceKind, mime: string): boolean =>
  families[kind].some((family) => mime.startsWith(family));

/** Site d'un lien vidéo sûr, ou rien. */
export function linkSite(text: string): string | undefined {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.')
      ? url.host
      : undefined;
  } catch {
    return undefined;
  }
}

export type DraftProblem = 'title' | 'content' | 'format' | 'link';

export function checkDraft(
  kind: ResourceKind,
  draft: ResourceDraft,
  content: ResourceContent | undefined,
  editing: boolean,
): DraftProblem[] {
  const problems: DraftProblem[] = [];
  if (!editing) {
    const link = kind === 'VIDEO' ? draft.link.trim() : '';
    if (content?.type === 'file' && !fits(kind, content.mime)) problems.push('format');
    else if (!content && !link) problems.push('content');
    else if (!content && !linkSite(link)) problems.push('link');
  }
  if (!draft.title.trim()) problems.push('title');
  return problems;
}
