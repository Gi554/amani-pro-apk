import type { IconName } from '../../components';

export type NoticeTarget = 'messages' | 'agenda' | 'groups';

/** Mêmes formes que celles du service. `label` vient d'une liste fixe : jamais de nom ni de message. */
export interface NoticeItem {
  id: number;
  label: string;
  read: boolean;
  time: number;
  target?: NoticeTarget;
}

export interface Notices {
  items: readonly NoticeItem[];
  page: number;
  more: boolean;
}

export type NoticeChoice = 'messages' | 'appointments' | 'updates' | 'reminders';
export type NoticePreferences = Record<NoticeChoice, boolean> & {
  /** Faux : le compte ne reçoit aucune notification, quels que soient les autres choix. */
  inApp: boolean;
};

export interface NoticeDay {
  /** Minuit, à l'heure du téléphone. */
  day: number;
  items: NoticeItem[];
}

/** Les plus récentes d'abord, rangées par jour. */
export function byDay(items: readonly NoticeItem[]): NoticeDay[] {
  const days: NoticeDay[] = [];
  for (const item of [...items].sort((a, b) => b.time - a.time)) {
    const day = new Date(item.time).setHours(0, 0, 0, 0);
    const last = days.at(-1);
    if (last?.day === day) last.items.push(item);
    else days.push({ day, items: [item] });
  }
  return days;
}

/** Un référent n'a pas de groupes : la notification reste lisible, sans lien. */
export const targetOf = (
  { target }: NoticeItem,
  role: 'PROFESSIONAL' | 'VOLUNTEER',
): NoticeTarget | undefined => (target === 'groups' && role !== 'PROFESSIONAL' ? undefined : target);

export const targetText: Record<NoticeTarget, { icon: IconName; open: string }> = {
  messages: { icon: 'talk', open: 'Ouvrir mes messages' },
  agenda: { icon: 'calendar', open: 'Ouvrir mon agenda' },
  groups: { icon: 'group', open: 'Ouvrir mes groupes' },
};

interface ChoiceRow {
  key: NoticeChoice;
  label: string;
  detail: string;
}

/** Les deux réglages fins ne servent que si les rendez-vous sont activés. */
export function choices({ appointments }: NoticePreferences): ChoiceRow[] {
  const rows: ChoiceRow[] = [
    { key: 'messages', label: 'Messages', detail: 'Quand une personne vous écrit' },
    { key: 'appointments', label: 'Rendez-vous', detail: 'Tout ce qui touche à votre agenda' },
  ];
  if (appointments) {
    rows.push(
      { key: 'updates', label: 'Changements', detail: 'Rendez-vous pris, déplacé ou annulé' },
      { key: 'reminders', label: 'Rappels', detail: 'Avant un rendez-vous' },
    );
  }
  return rows;
}
