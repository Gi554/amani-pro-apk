import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  describeDocument,
  DeskThumb,
  Notice,
  ProText,
  TextField,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { spokenDuration, type RecorderState } from '../messages/chatRules';
import { kinds, problemText } from './resourceMessages';
import type { DraftProblem, ResourceContent, ResourceDraft, ResourceKind } from './resourceRules';

export interface ResourceRecorder {
  state: RecorderState;
  limitMs: number;
  onStart: () => void;
  onFinish: () => void;
  /** Supprime l'audio en cours ou prêt. */
  onCancel: () => void;
  /** Écoute ou suspend l'audio prêt. */
  onListen?: () => void;
}

export interface ContentProps {
  /** Fichier choisi, pas encore envoyé. */
  file?: Extract<ResourceContent, { type: 'file' }>;
  /** Fichier refusé par le téléphone : format inconnu, trop lourd ou devenu inaccessible. */
  fileProblem?: 'unsupported' | 'too-large' | 'lost';
  onPickFile: () => void;
  onRemoveFile: () => void;
  /** Pour un audio ou un podcast. Absent si le micro n'est pas disponible. */
  recorder?: ResourceRecorder;
}

interface ContentFieldProps extends ContentProps {
  kind: ResourceKind;
  draft: ResourceDraft;
  onChangeDraft: (draft: ResourceDraft) => void;
  clip?: { durationMs: number };
  problems: readonly DraftProblem[];
}

const fileProblemText = {
  unsupported: 'Ce fichier n’est pas accepté.',
  'too-large': 'Ce fichier est trop lourd.',
  lost: 'Ce fichier n’est plus accessible. Choisissez-le de nouveau.',
} as const;

/** Le fichier, l'enregistrement ou le lien. Un seul à la fois. */
export function ContentField({
  kind,
  draft,
  onChangeDraft,
  file,
  fileProblem,
  onPickFile,
  onRemoveFile,
  recorder,
  clip,
  problems,
}: ContentFieldProps) {
  const { art, files } = kinds[kind];
  const voice = (kind === 'AUDIO' || kind === 'PODCAST') && !!recorder;
  const problem = fileProblem
    ? `${fileProblemText[fileProblem]}${fileProblem === 'lost' ? '' : ` ${files}`}`
    : problems.includes('format')
      ? `Ce fichier ne convient pas. ${files}`
      : problems.includes('content')
        ? problemText.content
        : undefined;
  return (
    <View style={{ gap: spacing.sm }}>
      {file || clip ? (
        <Sheet>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <DeskThumb art={art} />
            <View accessible style={{ flex: 1 }}>
              <ProText variant="bodyStrong" numberOfLines={2}>
                {file ? file.name : 'Votre enregistrement'}
              </ProText>
              <ProText color="inkMuted">
                {file
                  ? describeDocument(file.mime, file.size)
                  : spokenDuration(clip?.durationMs ?? 0)}
              </ProText>
            </View>
          </View>
          {clip && recorder?.onListen ? (
            <Button
              variant="outline"
              icon="play"
              label="Écouter ou suspendre"
              onPress={recorder.onListen}
            />
          ) : null}
          <Button
            variant="outline"
            label={file ? 'Retirer ce fichier' : 'Supprimer et recommencer'}
            onPress={file ? onRemoveFile : () => recorder?.onCancel()}
          />
        </Sheet>
      ) : (
        <>
          {voice ? (
            <Button icon="mic" label="Enregistrer ma voix" onPress={recorder.onStart} />
          ) : null}
          <Button
            variant={voice ? 'outline' : 'primary'}
            icon="attach"
            label="Choisir un fichier"
            onPress={onPickFile}
          />
          <ProText variant="caption" color="inkMuted">
            {files}
          </ProText>
          {kind === 'VIDEO' ? (
            <TextField
              label="Ou un lien vers la vidéo"
              placeholder="https://"
              value={draft.link}
              onChangeText={(link) => onChangeDraft({ ...draft, link })}
              error={problems.includes('link') ? problemText.link : undefined}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={2000}
            />
          ) : null}
        </>
      )}
      {problem ? <Notice message={problem} /> : null}
    </View>
  );
}

/** Une fiche posée sur la page. */
export function Sheet({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      {children}
    </View>
  );
}
