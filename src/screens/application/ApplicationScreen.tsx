import { View } from 'react-native';
import {
  Button,
  DeskPage,
  MenuRow,
  Notice,
  ProText,
  TextLink,
  Timeline,
  type DeskSceneName,
} from '../../components';
import { spacing } from '../../theme';
import { applicationErrorMessage, type ApplicationError } from './applicationErrors';
import {
  applicationSteps,
  countDocuments,
  type ApplicationRole,
  type ApplicationStatus,
  type ReceivedDocument,
} from './applicationRules';

export interface ApplicationScreenProps {
  role: ApplicationRole;
  status: ApplicationStatus;
  /** `null` quand la liste n'a pas pu être lue. */
  documents: readonly ReceivedDocument[] | null;
  /** Motif du refus, quand le serveur le transmet. */
  reason?: string;
  refreshing?: boolean;
  error?: ApplicationError;
  onRefresh: () => void;
  onOpenDocuments: () => void;
  onSignOut: () => void;
  /** Chaque entrée n'apparaît que si son action existe. */
  onOpenProfile?: () => void;
  onOpenSupport?: () => void;
  onOpenSettings?: () => void;
  onCorrect?: () => void;
  /** Compte ouvert : entre dans l'espace de travail. */
  onOpenWorkspace?: () => void;
  onOpenSlots?: () => void;
}

const scenes: Record<ApplicationStatus, DeskSceneName> = {
  pending: 'review',
  interview: 'interview',
  rejected: 'returned',
  approved: 'key',
  unknown: 'returned',
};

export function ApplicationScreen({
  role,
  status,
  documents,
  reason,
  refreshing = false,
  error,
  onRefresh,
  onOpenDocuments,
  onSignOut,
  onOpenProfile,
  onOpenSupport,
  onOpenSettings,
  onCorrect,
  onOpenWorkspace,
  onOpenSlots,
}: ApplicationScreenProps) {
  const people = role === 'VOLUNTEER' ? 'personnes' : 'patients';
  const text: Record<ApplicationStatus, { title: string; body: string }> = {
    pending: {
      title: 'Votre dossier est en cours d’examen',
      body: 'L’équipe Amani lit vos informations avant d’ouvrir votre compte.',
    },
    interview: {
      title: 'Faisons connaissance',
      body: 'La prochaine étape est un entretien avec l’équipe Amani.',
    },
    rejected: {
      title: 'Votre dossier n’a pas été accepté',
      body: `Vous ne pouvez pas accompagner de ${people} sur Amani avec ce dossier.`,
    },
    approved: {
      title: 'Votre compte est ouvert',
      body: 'Votre dossier est validé. Vous pouvez préparer votre espace.',
    },
    unknown: {
      title: 'Suivi indisponible',
      body: 'L’état de votre dossier n’a pas pu être lu. Réessayez dans un instant.',
    },
  };
  const { title, body } = text[status];
  const approved = status === 'approved';

  return (
    <DeskPage scene={scenes[status]}>
      <View accessibilityLiveRegion="polite" style={{ gap: spacing.xs }}>
        <ProText variant="title">{title}</ProText>
        <ProText variant="reading" color="inkMuted">
          {body}
        </ProText>
      </View>

      {status === 'pending' || status === 'interview' ? (
        <Timeline steps={applicationSteps(role, status)} />
      ) : null}

      {status === 'rejected' ? (
        <>
          <Notice
            title={reason ? 'Motif donné par l’équipe' : 'Motif non transmis'}
            message={
              reason ??
              (onOpenSupport
                ? 'Le motif n’est pas affiché dans l’application. Écrivez à l’équipe pour le connaître.'
                : 'Le motif n’est pas affiché dans l’application. Contactez l’équipe Amani pour le connaître.')
            }
          />
          {onCorrect ? <Button label="Corriger mon dossier" onPress={onCorrect} /> : null}
          {onOpenSupport ? (
            <Button
              label="Écrire à l’équipe"
              variant={onCorrect ? 'outline' : 'primary'}
              onPress={onOpenSupport}
            />
          ) : null}
        </>
      ) : null}

      {approved && onOpenWorkspace ? (
        <Button label="Ouvrir mon espace" onPress={onOpenWorkspace} />
      ) : null}

      {error ? <Notice message={applicationErrorMessage(error)} /> : null}
      {approved ? null : (
        <Button
          label={refreshing ? 'Actualisation en cours' : 'Actualiser le suivi'}
          variant={status === 'unknown' ? 'primary' : 'outline'}
          loading={refreshing}
          onPress={onRefresh}
        />
      )}

      <View>
        {approved && onOpenSlots ? (
          <MenuRow
            icon="calendar"
            label="Ouvrir vos créneaux"
            disabled={refreshing}
            onPress={onOpenSlots}
          />
        ) : null}
        {onOpenProfile ? (
          <MenuRow
            icon="person"
            label={approved ? 'Relire votre profil' : 'Mon profil'}
            disabled={refreshing}
            onPress={onOpenProfile}
          />
        ) : null}
        <MenuRow
          icon="attach"
          label="Mes justificatifs"
          detail={countDocuments(documents)}
          disabled={refreshing}
          onPress={onOpenDocuments}
        />
        {onOpenSupport && status !== 'rejected' ? (
          <MenuRow icon="talk" label="Assistance" disabled={refreshing} onPress={onOpenSupport} />
        ) : null}
        {onOpenSettings ? (
          <MenuRow icon="settings" label="Réglages" disabled={refreshing} onPress={onOpenSettings} />
        ) : null}
      </View>
      <TextLink label="Se déconnecter" align="center" disabled={refreshing} onPress={onSignOut} />
    </DeskPage>
  );
}
