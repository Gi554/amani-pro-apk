import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskPicture,
  Monogram,
  Notice,
  ObjectPage,
  ProText,
  TextLink,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { confirmText, groupErrorMessage, people, type GroupError } from './groupMessages';
import {
  invitable,
  isFull,
  membersOf,
  type Group,
  type GroupAction,
  type GroupContact,
} from './groupRules';

export interface GroupScreenProps {
  /** Objet de la dernière lecture, sans le recopier. */
  group: Group;
  contacts: readonly GroupContact[];
  busy?: boolean;
  error?: GroupError;
  /** Appelé après la confirmation à l'écran. */
  onAction: (action: GroupAction) => void;
  /** Relit les groupes après un conflit ou un résultat incertain. */
  onReload: () => void;
  /** Absent si la discussion ne peut pas s'ouvrir. */
  onOpenThread?: () => void;
  onBack: () => void;
}

type Asking = { action: GroupAction; label: string };

/** Un groupe : sa séance et ses participants. Donner une `key` par groupe. */
export function GroupScreen({
  group,
  contacts,
  busy = false,
  error,
  onAction,
  onReload,
  onOpenThread,
  onBack,
}: GroupScreenProps) {
  const { colors } = useTheme();
  const [asking, setAsking] = useState<Asking>();
  const [adding, setAdding] = useState(false);
  // Un résultat incertain le reste jusqu'à une nouvelle lecture, même si celle-ci échoue.
  const [doubted, setDoubted] = useState<Group>();
  useEffect(() => {
    if (error === 'group-check') setDoubted(group);
  }, [error]);
  useEffect(() => {
    setAsking(undefined);
    setAdding(false);
  }, [group]);
  useEffect(() => {
    if (error) setAsking(undefined);
  }, [error]);

  const back = useCallback(() => {
    if (busy) return;
    if (asking) setAsking(undefined);
    else if (adding) setAdding(false);
    else onBack();
  }, [busy, asking, adding, onBack]);

  const stale = error === 'group-check' || doubted === group;
  const members = membersOf(group, contacts);
  const candidates = invitable(group, contacts);
  const full = isFull(group);
  const locked = busy || stale || group.archived;
  const ask = (action: GroupAction, label = '') => setAsking({ action, label });
  const question = asking && confirmText(asking.action.action, asking.label);
  const status = group.archived ? 'Groupe archivé' : group.live ? 'Séance en cours' : 'Hors séance';

  return (
    <ObjectPage
      title={group.title}
      summary={status}
      object="gathering"
      heading="Groupes de parole"
      refreshing={false}
      onRefresh={onReload}
      onBack={back}
    >
      {error ? <Notice message={groupErrorMessage(error)} /> : null}
      {stale ? (
        <>
          {error ? null : <Notice message={groupErrorMessage('group-check')} />}
          <Button label="Relire le groupe" loading={busy} onPress={onReload} />
        </>
      ) : null}
      {group.schedule || group.languages ? (
        <View
          style={{
            gap: spacing.xxs,
            padding: spacing.md,
            borderRadius: radii.page,
            backgroundColor: colors.surface,
          }}
        >
          {group.schedule ? <ProText variant="bodyStrong">{group.schedule}</ProText> : null}
          {group.languages ? <ProText color="inkMuted">{group.languages}</ProText> : null}
        </View>
      ) : null}

      {question && asking && !stale ? (
        <ConfirmPanel
          title={question.title}
          message={question.message}
          confirmLabel={question.confirm}
          busy={busy}
          onConfirm={() => onAction(asking.action)}
          onCancel={() => setAsking(undefined)}
        />
      ) : adding && !locked ? (
        <View style={{ gap: spacing.xs }}>
          <ProText variant="heading">Qui ajouter ?</ProText>
          {candidates.map((contact) => (
            <PersonLine key={contact.user} label={contact.label}>
              <Button
                variant="outline"
                label="Ajouter"
                accessibilityHint={`Ajouter ${contact.label} au groupe`}
                onPress={() =>
                  ask({ action: 'add', id: group.id, user: contact.user }, contact.label)
                }
              />
            </PersonLine>
          ))}
          <TextLink label="Retour aux participants" onPress={() => setAdding(false)} />
        </View>
      ) : (
        <>
          {group.archived ? null : (
            <View style={{ gap: spacing.sm }}>
              {onOpenThread ? (
                <Button
                  variant={group.live ? 'primary' : 'outline'}
                  icon="talk"
                  label={group.live ? 'Rejoindre la discussion' : 'Lire la discussion'}
                  disabled={busy || stale}
                  onPress={onOpenThread}
                />
              ) : null}
              {group.live ? (
                <Button
                  variant="outline"
                  label="Terminer la séance"
                  disabled={locked}
                  onPress={() => ask({ action: 'end', id: group.id })}
                />
              ) : members.length ? (
                <Button
                  label="Ouvrir la séance"
                  disabled={locked}
                  onPress={() => ask({ action: 'start', id: group.id })}
                />
              ) : null}
            </View>
          )}
          <View style={{ gap: spacing.xs }}>
            <ProText variant="heading">{people(members.length)}</ProText>
            <ProText color="inkMuted">{`${group.capacity} places, sans vous compter`}</ProText>
            {members.length ? (
              members.map((member) => (
                <PersonLine
                  key={member.user}
                  label={member.label}
                  detail={member.known ? undefined : 'Vous ne suivez plus cette personne'}
                >
                  {member.known && !group.archived ? (
                    <Button
                      variant="outline"
                      label="Retirer"
                      accessibilityHint={`Retirer ${member.label} du groupe`}
                      disabled={locked}
                      onPress={() =>
                        ask({ action: 'remove', id: group.id, user: member.user }, member.label)
                      }
                    />
                  ) : null}
                </PersonLine>
              ))
            ) : (
              <>
                <DeskPicture scene="invite" />
                <ProText variant="reading" color="inkMuted">
                  Ajoutez au moins une personne pour ouvrir une séance.
                </ProText>
              </>
            )}
          </View>
          {group.archived ? null : full ? (
            <Notice icon="group" message="Toutes les places sont prises." />
          ) : candidates.length ? (
            <Button
              variant={members.length ? 'outline' : 'primary'}
              icon="person"
              label="Ajouter une personne"
              disabled={locked}
              onPress={() => setAdding(true)}
            />
          ) : (
            <Notice
              icon="person"
              message={
                contacts.length
                  ? 'Toutes les personnes que vous suivez sont déjà dans ce groupe.'
                  : 'Vous pourrez ajouter les personnes que vous suivez.'
              }
            />
          )}
        </>
      )}
    </ObjectPage>
  );
}

interface PersonLineProps {
  label: string;
  detail?: string;
  children?: ReactNode;
}

function PersonLine({ label, detail, children }: PersonLineProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        minHeight: sizes.row,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
      }}
    >
      <Monogram pseudonym={detail ? undefined : label} />
      <View accessible style={{ flexGrow: 1, flexShrink: 1, minWidth: 120 }}>
        <ProText variant="bodyStrong">{label}</ProText>
        {detail ? <ProText color="inkMuted">{detail}</ProText> : null}
      </View>
      {children}
    </View>
  );
}
