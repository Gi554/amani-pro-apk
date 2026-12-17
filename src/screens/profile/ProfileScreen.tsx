import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  LanguageField,
  languageList,
  Notice,
  ObjectPage,
  PlainPage,
  ProText,
  splitLanguages,
  TextField,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { fieldProblem, profileErrorMessage, type ProfileError } from './profileMessages';
import {
  checkProfile,
  draftOf,
  experience,
  sameProfile,
  type Profile,
  type ProfileDraft,
  type ProfileField,
  type ProfileRole,
} from './profileRules';

export interface ProfileScreenProps {
  role: ProfileRole;
  /** Objet de la dernière lecture ou du dernier enregistrement, sans le recopier. */
  profile: Profile;
  busy?: boolean;
  error?: ProfileError;
  /** Page où mène le retour. */
  heading?: string;
  /** `base` est le profil relu avant la modification. */
  onSave: (base: Profile, next: Profile) => void;
  onReload: () => void;
  onBack: () => void;
}

type Step = 'view' | 'edit' | 'review';

/** Profil public : le lire, le modifier, puis relire avant d'enregistrer. */
export function ProfileScreen({
  role,
  profile,
  busy = false,
  error,
  heading = 'Espace',
  onSave,
  onReload,
  onBack,
}: ProfileScreenProps) {
  const [step, setStep] = useState<Step>('view');
  const [base, setBase] = useState(profile);
  const [draft, setDraft] = useState<ProfileDraft>(() => draftOf(profile));
  const [checked, setChecked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [sent, setSent] = useState<Profile>();
  const [saved, setSaved] = useState(false);

  // Une nouvelle lecture confirme l'envoi, ou montre que le profil a changé ailleurs.
  useEffect(() => {
    if (profile === base) return;
    if (sent && sameProfile(sent, profile)) {
      setSaved(true);
      setStep('view');
    }
    if (step === 'view' || (sent && sameProfile(sent, profile))) setBase(profile);
    setSent(undefined);
  }, [profile]);
  useEffect(() => {
    if (error && !busy) setStep((value) => (value === 'review' ? 'edit' : value));
  }, [error, busy]);

  const moved = step !== 'view' && !sameProfile(base, profile);
  const outcome = checkProfile(base, draft, role);
  const next = 'profile' in outcome ? outcome.profile : undefined;
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(base));

  const view = useCallback(() => {
    setLeaving(false);
    setStep('view');
    setBase(profile);
  }, [profile]);
  const back = useCallback(() => {
    if (busy) return;
    if (step === 'review') setStep('edit');
    else if (leaving) setLeaving(false);
    else if (step === 'edit' && dirty) setLeaving(true);
    else if (step === 'edit') view();
    else onBack();
  }, [busy, step, leaving, dirty, view, onBack]);
  useBack(back);

  if (step === 'view') {
    return (
      <ObjectPage
        title="Mon profil"
        summary="Ce que les personnes lisent"
        object="card"
        heading={heading}
        refreshing={busy}
        onRefresh={onReload}
        onBack={back}
      >
        {error ? (
          <Notice message={profileErrorMessage(error)} />
        ) : saved ? (
          <Notice icon="check" message="Votre profil est enregistré." />
        ) : null}
        <Preview profile={profile} role={role} />
        <Button
          label="Modifier mon profil"
          icon="pen"
          disabled={busy}
          onPress={() => {
            setBase(profile);
            setDraft(draftOf(profile));
            setChecked(false);
            setSaved(false);
            setStep('edit');
          }}
        />
      </ObjectPage>
    );
  }

  if (step === 'review' && next && !moved) {
    return (
      <PlainPage onBack={back} backDisabled={busy} heading="Modifier mon profil">
        <ProText variant="title">Relisez votre profil</ProText>
        <ProText variant="reading" color="inkMuted">
          Voici ce que les personnes pourront lire.
        </ProText>
        <Preview profile={next} role={role} />
        <View style={{ gap: spacing.sm }}>
          <Button
            label="Enregistrer"
            loading={busy}
            onPress={() => {
              setSent(next);
              onSave(base, next);
            }}
          />
          <Button variant="outline" label="Modifier" disabled={busy} onPress={back} />
        </View>
      </PlainPage>
    );
  }

  return (
    <PlainPage onBack={back} backDisabled={busy} heading="Mon profil">
      <ProText variant="title">Modifier mon profil</ProText>
      {moved ? (
        <>
          <Notice message={profileErrorMessage('conflict')} />
          <Button label="Voir mon profil" disabled={busy} onPress={view} />
        </>
      ) : leaving ? (
        <ConfirmPanel
          title="Quitter sans enregistrer ?"
          message="Vos modifications seront perdues."
          confirmLabel="Oui, quitter"
          onConfirm={view}
          onCancel={() => setLeaving(false)}
        />
      ) : (
        <>
          {error ? (
            <Notice title="Profil non enregistré" message={profileErrorMessage(error)} />
          ) : null}
          <Fields
            role={role}
            draft={draft}
            problems={checked && 'problems' in outcome ? outcome.problems : []}
            onChange={(change) => setDraft({ ...draft, ...change })}
          />
          <Button
            label="Voir l’aperçu"
            disabled={!dirty}
            onPress={() => {
              setChecked(true);
              if (next) setStep('review');
            }}
          />
        </>
      )}
    </PlainPage>
  );
}

interface FieldsProps {
  role: ProfileRole;
  draft: ProfileDraft;
  problems: readonly ProfileField[];
  onChange: (change: Partial<ProfileDraft>) => void;
}

function Fields({ role, draft, problems, onChange }: FieldsProps) {
  const problem = (field: ProfileField) =>
    problems.includes(field) ? fieldProblem[field] : undefined;
  return (
    <>
      <TextField
        label="Présentation"
        hint="30 caractères au minimum. N’écrivez rien sur une personne que vous suivez."
        value={draft.bio}
        onChangeText={(bio) => onChange({ bio })}
        error={problem('bio')}
        multiline
      />
      {role === 'PROFESSIONAL' ? (
        <>
          <TextField
            label="Spécialité"
            value={draft.specialty}
            onChangeText={(specialty) => onChange({ specialty })}
            error={problem('specialty')}
            maxLength={255}
          />
          <TextField
            label="Années d’expérience"
            value={draft.years}
            onChangeText={(years) => onChange({ years })}
            error={problem('years')}
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      ) : null}
      <LanguageField
        label="Langues parlées"
        hint="Celles dans lesquelles vous pouvez accompagner une personne."
        value={splitLanguages(draft.languages)}
        onChange={(languages) => onChange({ languages: languages.join(', ') })}
        error={problem('languages')}
      />
      <TextField
        label="Pays"
        value={draft.country}
        onChangeText={(country) => onChange({ country })}
        error={problem('country')}
        maxLength={100}
      />
    </>
  );
}

/** Le profil comme une fiche posée sur la page. */
function Preview({ profile, role }: { profile: Profile; role: ProfileRole }) {
  const { colors } = useTheme();
  const professional = role === 'PROFESSIONAL';
  const facts = [
    { label: 'Expérience', value: professional ? experience(profile.years_of_experience) : '' },
    { label: 'Langues', value: languageList(profile.languages) },
    { label: 'Pays', value: profile.country },
  ];
  return (
    <View
      style={{
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <ProText variant="heading">
        {professional ? profile.specialty || 'Spécialité à compléter' : 'Référent spirituel'}
      </ProText>
      <ProText variant="reading">{profile.bio || 'Présentation à compléter'}</ProText>
      <View style={{ gap: spacing.sm }}>
        {facts.map(({ label, value }) =>
          value || label !== 'Expérience' ? (
            <View key={label} accessible>
              <ProText variant="caption" color="inkMuted">
                {label}
              </ProText>
              <ProText variant="bodyStrong">{value || 'À compléter'}</ProText>
            </View>
          ) : null,
        )}
      </View>
    </View>
  );
}
