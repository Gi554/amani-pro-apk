import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  LanguageField,
  languageList,
  Notice,
  PlainPage,
  ProText,
  splitLanguages,
  TextField,
  useBack,
} from '../../components';
import { groupErrorMessage, type GroupError } from './groupMessages';
import { checkGroup, MAX_CAPACITY, type GroupDraft, type NewGroup } from './groupRules';

export interface NewGroupScreenProps {
  busy?: boolean;
  error?: GroupError;
  onCreate: (group: NewGroup) => void;
  /** Relit la liste et ferme ce formulaire, après une création sans confirmation. */
  onReload: () => void;
  onBack: () => void;
}

/** Créer un groupe vide. Les personnes s'ajoutent ensuite, une par une. */
export function NewGroupScreen({
  busy = false,
  error,
  onCreate,
  onReload,
  onBack,
}: NewGroupScreenProps) {
  const [draft, setDraft] = useState<GroupDraft>({
    title: '',
    schedule: '',
    languages: '',
    capacity: '6',
  });
  const [checked, setChecked] = useState(false);
  // Sans confirmation, le groupe existe peut-être : un second envoi ferait un doublon.
  const [doubted, setDoubted] = useState(false);
  useEffect(() => {
    if (error === 'group-check') setDoubted(true);
  }, [error]);
  const back = useCallback(() => {
    if (!busy) onBack();
  }, [busy, onBack]);
  useBack(back);

  const outcome = checkGroup(draft);
  const problems = checked && 'problems' in outcome ? outcome.problems : [];
  const change = (next: Partial<GroupDraft>) => setDraft({ ...draft, ...next });

  if (doubted) {
    return (
      <PlainPage onBack={back} backDisabled={busy} heading="Groupes de parole">
        <ProText variant="title">Création non confirmée</ProText>
        <Notice message="Votre groupe existe peut-être déjà. Regardez la liste avant d’en créer un autre." />
        <Button label="Voir mes groupes" loading={busy} onPress={onReload} />
      </PlainPage>
    );
  }
  return (
    <PlainPage onBack={back} backDisabled={busy} heading="Groupes de parole">
      <ProText variant="title">Créer un groupe</ProText>
      {error ? <Notice message={groupErrorMessage(error)} /> : null}
      <TextField
        label="Nom du groupe"
        hint="Choisissez un nom discret : il s’affiche dans les notifications des participants."
        value={draft.title}
        onChangeText={(title) => change({ title })}
        error={problems.includes('title') ? 'Donnez un nom au groupe.' : undefined}
        disabled={busy}
        maxLength={60}
      />
      <TextField
        label="Jour et heure (facultatif)"
        hint="Par exemple : chaque jeudi à 18 h."
        value={draft.schedule}
        onChangeText={(schedule) => change({ schedule })}
        disabled={busy}
        maxLength={120}
      />
      <LanguageField
        label="Langues parlées (facultatif)"
        value={splitLanguages(draft.languages)}
        onChange={(languages) => change({ languages: languageList(languages) })}
        disabled={busy}
      />
      <TextField
        label="Nombre de places"
        hint="Sans vous compter."
        value={draft.capacity}
        onChangeText={(capacity) => change({ capacity })}
        error={
          problems.includes('capacity')
            ? `Écrivez un nombre entre 2 et ${MAX_CAPACITY}.`
            : undefined
        }
        disabled={busy}
        keyboardType="number-pad"
        maxLength={3}
      />
      <Button
        label="Créer le groupe"
        loading={busy}
        onPress={() => {
          setChecked(true);
          if ('group' in outcome) onCreate(outcome.group);
        }}
      />
    </PlainPage>
  );
}
