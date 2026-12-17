import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskPicture,
  Icon,
  Loading,
  Monogram,
  Notice,
  PlainPage,
  ProText,
  SegmentedControl,
  useBack,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { MeasureChart } from './MeasureChart';
import { peopleErrorMessage, peopleWords, type PeopleError } from './peopleMessages';
import {
  latestFirst,
  measures,
  nothingShared,
  parseDay,
  shortDate,
  type Measure,
  type PersonLink,
  type Role,
  type SharedEntry,
  type SharedFile,
  type SharedResult,
} from './peopleRules';

export interface PersonScreenProps {
  role: Role;
  /** Lien accepté et actif. */
  person: Pick<PersonLink, 'id' | 'label'>;
  /** À relire à chaque ouverture : la personne peut retirer un partage à tout moment. */
  shared?: SharedFile;
  refreshing?: boolean;
  /** Arrêt du suivi en cours. */
  closing?: boolean;
  error?: PeopleError;
  onRefresh: () => void;
  onWrite?: () => void;
  /** Met fin au suivi. Appelé après la confirmation à l'écran. */
  onClose?: () => void;
  onBack: () => void;
}

const FIRST_DAYS = 5;

const options = (Object.keys(measures) as Measure[]).map((value) => ({
  value,
  label: measures[value].label,
}));

/** Dossier d'une personne suivie : uniquement ce qu'elle a choisi de partager. */
export function PersonScreen({
  role,
  person,
  shared,
  refreshing = false,
  closing = false,
  error,
  onRefresh,
  onWrite,
  onClose,
  onBack,
}: PersonScreenProps) {
  const [ending, setEnding] = useState(false);
  useEffect(() => setEnding(false), [error, person.id]);
  const back = useCallback(() => {
    if (closing) return;
    if (ending) setEnding(false);
    else onBack();
  }, [closing, ending, onBack]);
  useBack(back);

  // Sans accès, rien de ce qui a été lu avant ne reste à l'écran.
  const lost = error === 'access' || error === 'denied';
  const file = lost ? undefined : shared;
  return (
    <PlainPage onBack={back} backDisabled={closing} heading={peopleWords[role].title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Monogram pseudonym={person.label} size={sizes.row} />
        <ProText variant="title" style={{ flex: 1 }}>
          {person.label}
        </ProText>
      </View>
      {error ? (
        <Notice
          title={lost ? 'Dossier fermé' : file ? 'Dossier non actualisé' : 'Dossier indisponible'}
          message={peopleErrorMessage(error)}
        />
      ) : null}
      {ending && onClose && !lost ? (
        <ConfirmPanel
          title="Arrêter ce suivi ?"
          message="Vous n’aurez plus accès à ce dossier ni à la conversation. Pour reprendre, cette personne devra envoyer une nouvelle demande."
          confirmLabel="Oui, arrêter"
          busy={closing}
          onConfirm={() => {
            if (!closing) onClose();
          }}
          onCancel={() => setEnding(false)}
        />
      ) : (
        <>
          {onWrite && !lost ? <Button label="Écrire" icon="talk" onPress={onWrite} /> : null}
          {file ? (
            <Shared file={file} />
          ) : error ? (
            <DeskPicture scene="unplugged" />
          ) : (
            <Loading label="Lecture du dossier" />
          )}
          {lost || (refreshing && !file) ? null : (
            <Button
              variant="outline"
              label={error ? 'Réessayer' : 'Actualiser le dossier'}
              loading={refreshing}
              onPress={onRefresh}
            />
          )}
          {onClose && !lost ? (
            <Button
              variant="outline"
              label="Arrêter le suivi"
              disabled={refreshing}
              onPress={() => setEnding(true)}
            />
          ) : null}
        </>
      )}
    </PlainPage>
  );
}

function Shared({ file }: { file: SharedFile }) {
  const now = Date.now();
  const { entries, results } = file;
  return (
    <>
      <Consent />
      {nothingShared(file) ? (
        <>
          <DeskPicture scene="folder" />
          <ProText variant="heading">Rien de partagé pour l’instant</ProText>
          <ProText variant="reading" color="inkMuted">
            Cette personne choisit ce qu’elle vous montre, et quand.
          </ProText>
        </>
      ) : (
        <>
          <Section title="Ses relevés">
            {entries === null ? (
              <Notice message="Les relevés n’ont pas pu être lus. Actualisez le dossier." />
            ) : entries.length ? (
              <Entries entries={entries} now={now} />
            ) : (
              <ProText color="inkMuted">Aucun relevé partagé sur 30 jours.</ProText>
            )}
          </Section>
          <Section title="Ses résultats de tests">
            {results === null ? (
              <Notice message="Les résultats n’ont pas pu être lus. Actualisez le dossier." />
            ) : results.length ? (
              <Results results={results} now={now} />
            ) : (
              <ProText color="inkMuted">Aucun résultat partagé.</ProText>
            )}
          </Section>
        </>
      )}
    </>
  );
}

function Consent() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.tint,
      }}
    >
      <Icon name="eye" color={colors.onTint} />
      <View style={{ flex: 1 }}>
        <ProText variant="bodyStrong" color="onTint">
          Partagé avec vous
        </ProText>
        <ProText color="onTint">
          Cette personne peut retirer un partage à tout moment. Ses notes et son carnet restent
          privés.
        </ProText>
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.sm, paddingTop: spacing.xs }}>
      <ProText variant="heading">{title}</ProText>
      {children}
    </View>
  );
}

function Entries({ entries, now }: { entries: readonly SharedEntry[]; now: number }) {
  const { colors } = useTheme();
  const [measure, setMeasure] = useState<Measure>('mood');
  const [all, setAll] = useState(false);
  const days = latestFirst(entries);
  const shown = all ? days : days.slice(0, FIRST_DAYS);
  return (
    <View style={{ gap: spacing.md }}>
      <SegmentedControl options={options} value={measure} onChange={setMeasure} />
      <MeasureChart entries={entries} measure={measure} now={now} />
      <View>
        {shown.map((entry) => (
          <View
            key={entry.id}
            accessible
            style={{
              paddingVertical: spacing.sm,
              borderTopWidth: borders.line,
              borderTopColor: colors.line,
            }}
          >
            <ProText variant="bodyStrong">{shortDate(parseDay(entry.date) ?? now, now)}</ProText>
            <ProText>
              {entry.emotions.length ? entry.emotions.join(', ') : 'Aucune émotion notée'}
            </ProText>
            {entry.context.length ? (
              <ProText variant="caption" color="inkMuted">
                {`D’où ça vient : ${entry.context.join(', ')}`}
              </ProText>
            ) : null}
          </View>
        ))}
      </View>
      {days.length > FIRST_DAYS ? (
        <Button
          variant="outline"
          label={all ? 'Voir moins de jours' : `Voir les ${days.length} jours`}
          onPress={() => setAll(!all)}
        />
      ) : null}
    </View>
  );
}

function Results({ results, now }: { results: readonly SharedResult[]; now: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <ProText color="inkMuted">
        Des repères donnés par des questionnaires. Ils ne remplacent pas votre évaluation.
      </ProText>
      {[...results]
        .sort((a, b) => b.completedAt - a.completedAt)
        .map((result) => (
          <View
            key={result.id}
            accessible
            style={{
              padding: spacing.md,
              borderRadius: radii.button,
              backgroundColor: colors.surface,
            }}
          >
            <ProText variant="caption" color="inkMuted">
              {shortDate(result.completedAt, now)}
            </ProText>
            <ProText variant="bodyStrong">{result.title}</ProText>
            <ProText>{result.label}</ProText>
            {result.description ? (
              <ProText variant="caption" color="inkMuted">
                {result.description}
              </ProText>
            ) : null}
          </View>
        ))}
    </View>
  );
}
