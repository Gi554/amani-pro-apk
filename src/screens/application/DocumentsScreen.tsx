import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import {
  Button,
  DeskPage,
  DocumentField,
  Icon,
  Notice,
  ProText,
  TextField,
  TextLink,
  type PickedDocument,
} from '../../components';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { applicationErrorMessage, type ApplicationError } from './applicationErrors';
import { titleProblem, type ReceivedDocument } from './applicationRules';

export interface DocumentsScreenProps {
  /** `null` quand la liste n'a pas pu être lue : l'ajout est alors bloqué. */
  documents: readonly ReceivedDocument[] | null;
  /** Document choisi, pas encore envoyé. Le fichier reste chez l'appelant. */
  picked?: PickedDocument;
  submitting?: boolean;
  refreshing?: boolean;
  /** Le dernier envoi a été confirmé par le serveur. */
  received?: boolean;
  error?: ApplicationError;
  /** Préversion : rappelle de n'utiliser que des documents fictifs. */
  testOnly?: boolean;
  onPick: () => void;
  onRemove: () => void;
  onSubmit: (title: string) => void;
  onRefresh: () => void;
  onBack: () => void;
}

export function DocumentsScreen({
  documents,
  picked,
  submitting = false,
  refreshing = false,
  received = false,
  error,
  testOnly = false,
  onPick,
  onRemove,
  onSubmit,
  onRefresh,
  onBack,
}: DocumentsScreenProps) {
  const [title, setTitle] = useState('');
  const [checked, setChecked] = useState(false);
  const busy = submitting || refreshing;
  const problem = titleProblem(title, documents ?? []);

  // Un autre document, ou plus aucun : l'ancien nom ne vaut plus.
  useEffect(() => {
    setTitle('');
    setChecked(false);
  }, [picked?.name, picked?.size]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) onBack();
      return true;
    });
    return () => subscription.remove();
  }, [busy, onBack]);

  function submit() {
    if (busy) return;
    setChecked(true);
    if (!problem) onSubmit(title.trim());
  }

  return (
    <DeskPage scene="diplomas" heading="Mon dossier" onBack={onBack} backDisabled={busy}>
      <ProText variant="title">Mes justificatifs</ProText>
      {testOnly ? (
        <Notice icon="lock" message="Préversion : utilisez uniquement des documents fictifs." />
      ) : null}
      {received && !error && !picked ? (
        <Notice icon="check" message="Document reçu. L’équipe Amani pourra le lire." />
      ) : null}

      {documents === null ? (
        <Notice
          title="Liste indisponible"
          message="Actualisez la liste avant d’ajouter un document."
          action={{
            label: refreshing ? 'Actualisation en cours' : 'Actualiser',
            onPress: onRefresh,
            disabled: busy,
          }}
        />
      ) : documents.length ? (
        <View>
          {documents.map((item) => (
            <DocumentRow key={item.id} title={item.title} />
          ))}
        </View>
      ) : (
        <ProText variant="reading" color="inkMuted">
          Aucun document pour le moment.
        </ProText>
      )}

      {error ? <Notice message={applicationErrorMessage(error)} /> : null}

      {documents === null ? null : picked ? (
        <>
          <DocumentField
            label="Document à envoyer"
            document={picked}
            onPick={onPick}
            onRemove={onRemove}
            hint="PDF, Word, texte ou image, 10 Mo au maximum."
            disabled={busy}
          />
          <TextField
            label="Nom du document"
            hint="Par exemple Attestation d’exercice."
            value={title}
            onChangeText={setTitle}
            error={checked ? problem : undefined}
            disabled={busy}
            maxLength={100}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <Button
            label={submitting ? 'Envoi en cours' : 'Envoyer ce document'}
            loading={submitting}
            disabled={refreshing}
            onPress={submit}
          />
        </>
      ) : (
        <>
          <Button
            label="Ajouter un document"
            variant="outline"
            icon="attach"
            disabled={busy}
            onPress={onPick}
          />
          <ProText variant="caption" color="inkMuted">
            PDF, Word, texte ou image, 10 Mo au maximum.
          </ProText>
          <TextLink
            label={refreshing ? 'Actualisation en cours' : 'Actualiser la liste'}
            align="center"
            disabled={busy}
            onPress={onRefresh}
          />
        </>
      )}
    </DeskPage>
  );
}

function DocumentRow({ title }: { title: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${title}, reçu`}
      style={{
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
      }}
    >
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong">{title}</ProText>
        <ProText variant="caption" color="inkMuted">
          Reçu
        </ProText>
      </View>
      <Icon name="check" color={colors.action} />
    </View>
  );
}
