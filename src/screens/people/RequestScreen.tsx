import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskPage,
  Monogram,
  Notice,
  ProText,
  useBack,
} from '../../components';
import { spacing } from '../../theme';
import {
  decisionText,
  mustReread,
  peopleErrorMessage,
  peopleWords,
  type PeopleError,
} from './peopleMessages';
import type { Decision, PersonLink, Role } from './peopleRules';

export interface RequestScreenProps {
  role: Role;
  /** Objet renvoyé par la dernière lecture, sans le recopier. */
  link: PersonLink;
  busy?: boolean;
  error?: PeopleError;
  /** Appelé après la confirmation à l'écran : ne pas la redemander. */
  onDecide: (decision: Decision) => void;
  /** Relit la liste après un changement ou une décision incertaine. */
  onReload: () => void;
  onBack: () => void;
}

export function RequestScreen({
  role,
  link,
  busy = false,
  error,
  onDecide,
  onReload,
  onBack,
}: RequestScreenProps) {
  const [decision, setDecision] = useState<Decision>();
  // Une erreur ou un changement referme la confirmation : rien ne repart sans un nouveau choix.
  useEffect(() => setDecision(undefined), [error, link.id, link.pending]);
  // Le doute dure jusqu'à ce qu'une nouvelle lecture remplace le lien, même si la relecture échoue.
  const [doubted, setDoubted] = useState<PersonLink>();
  useEffect(() => {
    if (mustReread(error)) setDoubted(link);
  }, [error]);

  const back = useCallback(() => {
    if (busy) return;
    if (decision) setDecision(undefined);
    else onBack();
  }, [busy, decision, onBack]);
  useBack(back);

  const stale = mustReread(error) || doubted === link || !link.pending;
  return (
    <DeskPage
      scene="returned"
      onBack={back}
      backDisabled={busy}
      heading={peopleWords[role].title}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Monogram pseudonym={link.label} />
        <View style={{ flex: 1 }}>
          <ProText color="inkMuted">Demande de suivi</ProText>
          <ProText variant="title">{link.label}</ProText>
        </View>
      </View>
      {error ? (
        <Notice message={peopleErrorMessage(error)} />
      ) : link.pending ? null : (
        <Notice message="Cette demande n’attend plus de réponse." />
      )}
      {stale ? (
        <Button label="Relire la liste" loading={busy} onPress={onReload} />
      ) : decision ? (
        <ConfirmPanel
          title={decisionText[decision].title}
          message={decisionText[decision].message}
          confirmLabel={decisionText[decision].confirm}
          busy={busy}
          onConfirm={() => {
            if (!busy) onDecide(decision);
          }}
          onCancel={() => setDecision(undefined)}
        />
      ) : (
        <>
          <ProText variant="reading" color="inkMuted">
            Cette personne aimerait que vous l’accompagniez. Son dossier reste fermé tant que vous
            n’avez pas accepté.
          </ProText>
          <View style={{ gap: spacing.sm }}>
            <Button
              label={decisionText.accept.label}
              disabled={busy}
              onPress={() => setDecision('accept')}
            />
            <Button
              variant="outline"
              label={decisionText.reject.label}
              disabled={busy}
              onPress={() => setDecision('reject')}
            />
          </View>
        </>
      )}
    </DeskPage>
  );
}
