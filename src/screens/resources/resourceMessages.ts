import type { DraftProblem, ResourceKind, ResourceStatus } from './resourceRules';

/** Codes levés par les ressources. Aucun message du serveur n'est affiché. */
const errors = {
  'draft-invalid': 'Le serveur a refusé ce brouillon. Vérifiez le titre et le contenu.',
  'draft-check': 'L’enregistrement n’est pas confirmé. Regardez vos brouillons avant de recommencer.',
  'draft-conflict': 'Cette ressource a changé. Relisez la liste avant de continuer.',
  'resource-check': 'La modification n’est pas confirmée. Relisez la liste avant de continuer.',
  denied: 'Cette action n’est pas autorisée pour ce compte.',
  limited: 'Trop de demandes. Patientez quelques minutes avant de réessayer.',
  offline: 'Connexion indisponible. Vérifiez votre réseau, puis réessayez.',
  timeout: 'La réponse met trop de temps à arriver. Réessayez dans un instant.',
  unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
} as const;

export type ResourceError = keyof typeof errors;

/** Une demande annulée ou déjà en cours n'est pas une erreur à montrer. */
export const toResourceError = (reason: unknown): ResourceError | undefined => {
  if (reason === 'cancelled' || reason === 'busy') return undefined;
  return typeof reason === 'string' && Object.hasOwn(errors, reason)
    ? (reason as ResourceError)
    : 'unavailable';
};

export const resourceErrorMessage = (error: ResourceError): string => errors[error];

/** Après ces erreurs, seule une nouvelle lecture dit ce qui a été enregistré. */
export const mustReread = (error?: ResourceError): boolean =>
  error === 'draft-check' || error === 'draft-conflict' || error === 'resource-check';

export const kinds = {
  VIDEO: {
    label: 'Vidéo',
    title: 'Préparer une vidéo',
    detail: 'Fichier ou lien',
    files: 'MP4, WebM ou MOV, 25 Mo au plus.',
    art: 'video',
  },
  AUDIO: {
    label: 'Audio',
    title: 'Préparer un audio',
    detail: 'À enregistrer ou à choisir',
    files: 'MP3, M4A, OGG ou WAV, 10 Mo au plus.',
    art: 'audio',
  },
  PODCAST: {
    label: 'Podcast',
    title: 'Préparer un podcast',
    detail: 'À enregistrer ou à choisir',
    files: 'MP3, M4A, OGG ou WAV, 10 Mo au plus.',
    art: 'podcast',
  },
  DOCUMENT: {
    label: 'Document',
    title: 'Préparer un document',
    detail: 'PDF ou texte',
    files: 'PDF ou texte, 10 Mo au plus.',
    art: 'document',
  },
  IMAGE: {
    label: 'Image',
    title: 'Préparer une image',
    detail: 'Affiche ou schéma',
    files: 'JPEG, PNG, GIF ou WebP, 5 Mo au plus.',
    art: 'image',
  },
} as const satisfies Record<ResourceKind, unknown>;

/** Un format ajouté plus tard par le serveur reste lisible. */
export const kindOf = (kind: string) =>
  Object.hasOwn(kinds, kind) ? kinds[kind as ResourceKind] : kinds.DOCUMENT;

export const problemText: Record<Exclude<DraftProblem, 'format'>, string> = {
  title: 'Donnez un titre à cette ressource.',
  content: 'Ajoutez un contenu avant de continuer.',
  link: 'Écrivez un lien complet, qui commence par https://.',
};

export const statusText: Record<
  ResourceStatus,
  { tab: string; label: string; detail: string; empty: string }
> = {
  draft: {
    tab: 'Brouillons',
    label: 'Brouillon',
    detail: 'Ce brouillon n’est visible que par vous.',
    empty: 'Aucun brouillon.',
  },
  published: {
    tab: 'Publiées',
    label: 'Publiée',
    detail: 'Les personnes peuvent consulter cette ressource.',
    empty: 'Aucune ressource publiée.',
  },
  archived: {
    tab: 'Archives',
    label: 'Archivée',
    detail: 'Cette ressource n’est plus visible et ne se modifie plus.',
    empty: 'Aucune archive.',
  },
};

export const doneText = {
  saved: 'Votre brouillon est enregistré.',
  archived: 'Le brouillon est archivé.',
  unpublished: 'La ressource n’est plus publiée. Elle est dans vos brouillons.',
} as const;
