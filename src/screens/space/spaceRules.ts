import type { DeskTileProps, IconName } from '../../components';

export type SpaceRole = 'PROFESSIONAL' | 'VOLUNTEER';

/** Pages ouvertes depuis l'onglet Espace. */
export type SpacePage =
  | 'activity'
  | 'earnings'
  | 'groups'
  | 'resources'
  | 'profile'
  | 'pricing'
  | 'withdrawals'
  | 'claims'
  | 'alerts'
  | 'notices'
  | 'account'
  | 'application';

interface Tile extends Pick<DeskTileProps, 'art' | 'label' | 'detail'> {
  page: SpacePage;
}

interface Row {
  page: SpacePage;
  icon: IconName;
  label: string;
  detail: string;
  waiting?: boolean;
}

const tiles: readonly Tile[] = [
  { page: 'earnings', art: 'coins', label: 'Mes revenus', detail: 'Solde et paiements' },
  { page: 'groups', art: 'gathering', label: 'Groupes', detail: 'Séances à plusieurs' },
  { page: 'resources', art: 'media', label: 'Ressources', detail: 'Vidéos, audios, documents' },
  { page: 'profile', art: 'card', label: 'Mon profil', detail: 'Ce que les personnes voient' },
];

/** Pages que ce rôle ne peut pas ouvrir, même si on les demande. Le serveur les refuse aussi. */
const closed: Record<SpaceRole, readonly SpacePage[]> = {
  PROFESSIONAL: [],
  // Le serveur réserve les groupes de parole aux professionnels.
  VOLUNTEER: ['groups'],
};

/** Une page absente de `pages` n'est pas proposée : elle n'existe pas encore, ou n'est pas permise. */
export function spaceMenu(
  role: SpaceRole,
  pages: readonly SpacePage[],
  newNotice = false,
): { tiles: Tile[]; money: Row[]; account: Row[] } {
  const shown = ({ page }: { page: SpacePage }) =>
    pages.includes(page) && !closed[role].includes(page);
  const money: Row[] = [
    { page: 'activity', icon: 'calendar', label: 'Mon activité', detail: 'Séances payées et revenus par mois' },
    // Le tarif d'un référent est fixé par la plateforme : il ne règle que sa messagerie.
    role === 'VOLUNTEER'
      ? { page: 'pricing', icon: 'settings', label: 'Accès à mes messages', detail: 'Gratuit ou payant' }
      : { page: 'pricing', icon: 'pen', label: 'Mes tarifs', detail: 'Prix de la consultation' },
    { page: 'withdrawals', icon: 'send', label: 'Mes retraits', detail: 'Demandes et versements' },
    { page: 'claims', icon: 'talk', label: 'Mes réclamations', detail: 'Un montant à vérifier' },
  ];
  const account: Row[] = [
    { page: 'account', icon: 'lock', label: 'Compte et confidentialité', detail: 'Profil, dossier et notifications' },
    { page: 'alerts', icon: 'alert', label: 'Alertes de détresse', detail: 'Celles qui vous sont adressées' },
    {
      page: 'notices',
      icon: 'bell',
      label: 'Notifications',
      detail: newNotice ? 'Une nouveauté à lire' : 'Rendez-vous, messages et avis',
      waiting: newNotice,
    },
    {
      page: 'application',
      icon: 'attach',
      label: 'Mon dossier',
      detail: 'Justificatifs et validation du compte',
    },
  ];
  return {
    tiles: tiles.filter(shown),
    money: money.filter(shown),
    account: account.filter(shown),
  };
}

export const roleName: Record<SpaceRole, string> = {
  PROFESSIONAL: 'Professionnel de santé mentale',
  VOLUNTEER: 'Référent spirituel',
};
