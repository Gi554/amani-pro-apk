import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  Notice,
  PlainPage,
  ProText,
  TextField,
  useBack,
} from '../../components';
import { spacing } from '../../theme';
import { RecorderProblem } from '../messages/Composer';
import { ContentField, Sheet, type ContentProps } from './ContentField';
import { RecordingView } from './RecordingView';
import {
  kinds,
  mustReread,
  problemText,
  resourceErrorMessage,
  type ResourceError,
} from './resourceMessages';
import {
  checkDraft,
  emptyDraft,
  linkSite,
  type Resource,
  type ResourceContent,
  type ResourceDraft,
  type ResourceKind,
} from './resourceRules';

export type { ResourceRecorder } from './ContentField';

export interface ComposeScreenProps extends ContentProps {
  kind: ResourceKind;
  /** Brouillon déjà enregistré. Son contenu ne change pas, seulement le titre et la description. */
  editing?: Resource;
  /** Gardé par l'appelant : le sélecteur d'Android met l'application en arrière-plan. */
  draft: ResourceDraft;
  onChangeDraft: (draft: ResourceDraft) => void;
  onOpenSettings?: () => void;
  /** Dessine le contenu choisi ou enregistré : lecteur, image ou bouton d'ouverture. */
  renderContent?: () => ReactNode;
  localFilesOnly?: boolean;
  saving?: boolean;
  error?: ResourceError;
  /** Un seul essai par appui. Enregistre toujours un brouillon, jamais une publication. */
  onSave: () => void;
  /** Relit la liste et ferme cette page, après un résultat incertain. */
  onReload: () => void;
  /** Appelé après la confirmation s'il y avait une saisie. Oublie le fichier et l'audio. */
  onLeave: () => void;
}

/** Préparer un brouillon, le relire, puis l'enregistrer. */
export function ComposeScreen({
  kind,
  editing,
  draft,
  onChangeDraft,
  onOpenSettings,
  renderContent,
  localFilesOnly = false,
  saving = false,
  error,
  onSave,
  onReload,
  onLeave,
  ...source
}: ComposeScreenProps) {
  const { file, recorder } = source;
  const [preview, setPreview] = useState(false);
  const [checked, setChecked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Sans confirmation, le brouillon existe peut-être : un second envoi ferait un doublon.
  const [doubted, setDoubted] = useState<ResourceError>();
  useEffect(() => {
    if (mustReread(error)) setDoubted(error);
    if (error) setPreview(false);
  }, [error]);

  const state = recorder?.state;
  const phase = state?.phase;
  const clip = state?.phase === 'ready' || state?.phase === 'sending' ? state.clip : undefined;
  const content: ResourceContent | undefined =
    file ?? (clip ? { type: 'voice', durationMs: clip.durationMs } : undefined);
  const problems = checkDraft(kind, draft, content, !!editing);
  const initial = editing
    ? { ...emptyDraft, title: editing.title, description: editing.description }
    : emptyDraft;
  const dirty =
    !!content ||
    draft.title !== initial.title ||
    draft.description !== initial.description ||
    draft.link !== initial.link;

  const back = useCallback(() => {
    if (saving || phase === 'finishing') return;
    // Le bouton retour garde l'audio en l'arrêtant : il ne l'efface pas.
    if (phase === 'recording') recorder?.onFinish();
    else if (phase === 'permission') recorder?.onCancel();
    else if (doubted) onReload();
    else if (leaving) setLeaving(false);
    else if (preview) setPreview(false);
    else if (dirty) setLeaving(true);
    else onLeave();
  }, [saving, phase, recorder, doubted, onReload, leaving, preview, dirty, onLeave]);
  useBack(back);

  if (recorder && (phase === 'permission' || phase === 'recording' || phase === 'finishing')) {
    return (
      <RecordingView
        phase={phase}
        limitMs={recorder.limitMs}
        onFinish={recorder.onFinish}
        onCancel={recorder.onCancel}
      />
    );
  }
  if (doubted) {
    return (
      <PlainPage onBack={back} backDisabled={saving} heading="Mes ressources">
        <ProText variant="title">À vérifier</ProText>
        <Notice message={resourceErrorMessage(doubted)} />
        <ProText color="inkMuted">Votre texte, pour le copier si besoin :</ProText>
        <Sheet>
          <ProText variant="bodyStrong" selectable>
            {draft.title}
          </ProText>
          {draft.description ? <ProText selectable>{draft.description}</ProText> : null}
        </Sheet>
        <Button label="Relire mes ressources" loading={saving} onPress={onReload} />
      </PlainPage>
    );
  }
  if (leaving) {
    return (
      <PlainPage onBack={back} heading="Mes ressources">
        <ConfirmPanel
          title="Quitter sans enregistrer ?"
          message="Votre saisie et le contenu choisi seront perdus."
          confirmLabel="Oui, quitter"
          onConfirm={onLeave}
          onCancel={() => setLeaving(false)}
        />
      </PlainPage>
    );
  }
  const { label, title } = kinds[kind];
  if (preview && !problems.length) {
    return (
      <PlainPage onBack={back} backDisabled={saving} heading="Modifier">
        <ProText variant="title">Relisez votre brouillon</ProText>
        <Sheet>
          <ProText variant="caption" color="inkMuted">
            {label}
          </ProText>
          <ProText variant="heading">{draft.title.trim()}</ProText>
          {draft.description.trim() ? (
            <ProText variant="reading">{draft.description.trim()}</ProText>
          ) : null}
          {clip && recorder?.onListen ? (
            <Button
              variant="outline"
              icon="play"
              label="Écouter ou suspendre"
              disabled={saving}
              onPress={recorder.onListen}
            />
          ) : !content && !editing ? (
            <ProText variant="bodyStrong">{`Vidéo sur ${linkSite(draft.link)}`}</ProText>
          ) : (
            renderContent?.()
          )}
        </Sheet>
        <ProText color="inkMuted">
          {localFilesOnly && content
            ? 'Aperçu sur ce téléphone uniquement. Aucun fichier ne sera envoyé ni enregistré comme brouillon.'
            : 'Ce brouillon ne sera pas publié. N’ajoutez aucune information sur un patient.'}
        </ProText>
        <View style={{ gap: spacing.sm }}>
          {localFilesOnly && content ? null : (
            <Button label="Enregistrer le brouillon" loading={saving} onPress={onSave} />
          )}
          <Button variant="outline" label="Modifier" disabled={saving} onPress={back} />
        </View>
      </PlainPage>
    );
  }
  return (
    <PlainPage onBack={back} backDisabled={saving} heading="Mes ressources">
      <ProText variant="title">{editing ? 'Modifier le texte' : title}</ProText>
      {error ? (
        <Notice title="Brouillon non enregistré" message={resourceErrorMessage(error)} />
      ) : null}
      {localFilesOnly ? (
        <Notice message={kind === 'VIDEO'
          ? 'Vous pouvez enregistrer un lien vidéo. Les fichiers restent en aperçu local.'
          : 'Aperçu uniquement. Les fichiers et enregistrements ne seront pas envoyés. La saisie sera perdue en quittant.'} />
      ) : null}
      {editing ? null : (
        <ContentField
          {...source}
          kind={kind}
          draft={draft}
          onChangeDraft={onChangeDraft}
          clip={clip}
          problems={checked ? problems : []}
        />
      )}
      {state && !editing ? <RecorderProblem state={state} onOpenSettings={onOpenSettings} /> : null}
      <TextField
        label="Titre"
        value={draft.title}
        onChangeText={(title) => onChangeDraft({ ...draft, title })}
        error={checked && problems.includes('title') ? problemText.title : undefined}
        maxLength={255}
      />
      <TextField
        label="Description (facultatif)"
        hint="N’écrivez aucun nom ni détail sur une personne que vous suivez."
        value={draft.description}
        onChangeText={(description) => onChangeDraft({ ...draft, description })}
        multiline
      />
      <Button
        label="Voir l’aperçu"
        disabled={!!editing && !dirty}
        onPress={() => {
          setChecked(true);
          if (!problems.length) setPreview(true);
        }}
      />
    </PlainPage>
  );
}
