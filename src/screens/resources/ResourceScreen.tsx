import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button, ConfirmPanel, Notice, PlainPage, ProText, useBack } from '../../components';
import { spacing } from '../../theme';
import { dateName } from '../finance/financeRules';
import {
  kindOf,
  mustReread,
  resourceErrorMessage,
  statusText,
  type ResourceError,
} from './resourceMessages';
import { statusOf, type Resource } from './resourceRules';
import { StatusTag } from './StatusTag';

export interface ResourceScreenProps {
  /** Objet de la dernière lecture, sans le recopier. */
  resource: Resource;
  busy?: boolean;
  error?: ResourceError;
  /** Lecteur, image ou bouton d'ouverture du fichier enregistré. */
  renderContent?: () => ReactNode;
  onEdit: () => void;
  /** Appelés après la confirmation à l'écran. */
  onArchive: () => void;
  onUnpublish: () => void;
  onReload: () => void;
  onBack: () => void;
}

const questions = {
  archive: {
    title: 'Archiver ce brouillon ?',
    message:
      'Vous ne pourrez plus le modifier ni le reprendre dans l’application. Amani garde le fichier.',
    confirm: 'Oui, archiver',
  },
  unpublish: {
    title: 'Retirer cette ressource ?',
    message: 'Les personnes ne pourront plus la consulter. Elle reviendra dans vos brouillons.',
    confirm: 'Oui, retirer',
  },
} as const;

/** Une ressource enregistrée. Donner une `key` par ressource. */
export function ResourceScreen({
  resource,
  busy = false,
  error,
  renderContent,
  onEdit,
  onArchive,
  onUnpublish,
  onReload,
  onBack,
}: ResourceScreenProps) {
  const [asking, setAsking] = useState<keyof typeof questions>();
  // Un résultat incertain le reste jusqu'à une nouvelle lecture.
  const [doubted, setDoubted] = useState<Resource>();
  useEffect(() => {
    if (mustReread(error)) setDoubted(resource);
    if (error) setAsking(undefined);
  }, [error]);
  useEffect(() => setAsking(undefined), [resource]);
  const back = useCallback(() => {
    if (busy) return;
    if (asking) setAsking(undefined);
    else onBack();
  }, [busy, asking, onBack]);
  useBack(back);

  const status = statusOf(resource);
  const stale = mustReread(error) || doubted === resource;
  const question = asking && questions[asking];
  return (
    <PlainPage onBack={back} backDisabled={busy} heading="Mes ressources">
      <View style={{ gap: spacing.xs }}>
        <StatusTag status={status} />
        <ProText variant="title">{resource.title}</ProText>
        <ProText color="inkMuted">
          {`${kindOf(resource.kind).label}, ${dateName(Date.parse(resource.stamp))}`}
        </ProText>
      </View>
      {error || stale ? (
        <Notice message={resourceErrorMessage(error ?? 'resource-check')} />
      ) : null}
      {resource.description ? <ProText variant="reading">{resource.description}</ProText> : null}
      {resource.linkHost ? (
        <ProText variant="bodyStrong">{`Vidéo sur ${resource.linkHost}`}</ProText>
      ) : status === 'archived' ? null : (
        renderContent?.()
      )}
      <ProText color="inkMuted">{statusText[status].detail}</ProText>
      {stale ? (
        <Button label="Relire mes ressources" loading={busy} onPress={onReload} />
      ) : question ? (
        <ConfirmPanel
          title={question.title}
          message={question.message}
          confirmLabel={question.confirm}
          busy={busy}
          onConfirm={asking === 'archive' ? onArchive : onUnpublish}
          onCancel={() => setAsking(undefined)}
        />
      ) : status === 'draft' ? (
        <View style={{ gap: spacing.sm }}>
          <Button icon="pen" label="Modifier le texte" disabled={busy} onPress={onEdit} />
          <Button
            variant="outline"
            label="Archiver"
            disabled={busy}
            onPress={() => setAsking('archive')}
          />
        </View>
      ) : status === 'published' ? (
        <Button
          variant="outline"
          label="Retirer de la publication"
          disabled={busy}
          onPress={() => setAsking('unpublish')}
        />
      ) : null}
    </PlainPage>
  );
}
