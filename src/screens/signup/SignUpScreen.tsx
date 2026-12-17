import { useEffect, useState } from 'react';
import { AccessibilityInfo, BackHandler } from 'react-native';
import {
  Button,
  DeskPage,
  Notice,
  ProText,
  type DeskSceneName,
  type PickedDocument,
} from '../../components';
import { RoleStep } from './RoleStep';
import { signUpProblem, type SignUpError } from './signUpErrors';
import {
  emptySignUp,
  signUpProblems,
  signUpSteps,
  type SignUpField,
  type SignUpRole,
  type SignUpStep,
  type SignUpValues,
} from './signUpRules';
import { AccountStep, DocumentStep, IdentityStep, PracticeStep } from './steps';

export interface SignUpScreenProps {
  submitting?: boolean;
  /** Réponse au dernier envoi, ou `document` si le fichier choisi est refusé. À retirer ensuite. */
  error?: SignUpError;
  /** Préversion : rappelle de n'utiliser que des informations fictives. */
  testOnly?: boolean;
  /**
   * Application en arrière-plan. L'écran ne montre plus rien et oublie le mot de passe, mais garde
   * le reste : le sélecteur de documents d'Android met l'application en arrière-plan.
   */
  hidden?: boolean;
  initialTimezone?: string;
  /** Document choisi. Le fichier lui-même reste chez l'appelant. */
  document?: PickedDocument;
  onPickDocument: () => void;
  onRemoveDocument: () => void;
  onSubmit: (role: SignUpRole, values: SignUpValues) => void;
  /** Quitte l'inscription. */
  onBack: () => void;
}

const titles: Record<SignUpStep, string> = {
  identity: 'Votre identité',
  practice: 'Votre activité',
  document: 'Votre justificatif',
  account: 'Votre compte',
};
const scenes: Record<SignUpStep, DeskSceneName> = {
  identity: 'form',
  practice: 'work',
  document: 'diplomas',
  account: 'key',
};

export function SignUpScreen({
  submitting = false,
  error,
  testOnly = false,
  hidden = false,
  initialTimezone = '',
  document,
  onPickDocument,
  onRemoveDocument,
  onSubmit,
  onBack,
}: SignUpScreenProps) {
  const [role, setRole] = useState<SignUpRole>();
  /** -1 : choix du profil. */
  const [index, setIndex] = useState(-1);
  const [values, setValues] = useState(() => emptySignUp(initialTimezone));
  /** Étape dont les champs vides sont signalés. */
  const [checked, setChecked] = useState<SignUpStep>();
  /** Champs modifiés depuis la dernière réponse : leur erreur ne vaut plus. */
  const [edited, setEdited] = useState<ReadonlySet<SignUpField>>(new Set());

  const step = signUpSteps[index];
  const total = signUpSteps.length;
  const volunteer = role === 'VOLUNTEER';
  const title = step
    ? step === 'practice' && volunteer
      ? 'Votre engagement'
      : titles[step]
    : undefined;

  useEffect(() => {
    if (hidden) setValues((old) => ({ ...old, password: '', confirmation: '' }));
  }, [hidden]);

  // Une réponse du serveur rouvre l'étape à corriger.
  useEffect(() => {
    if (submitting || !error) return;
    setEdited(new Set());
    const target = signUpProblem(error).step;
    if (target) setIndex((old) => (old < 0 ? old : signUpSteps.indexOf(target)));
  }, [submitting, error]);

  useEffect(() => {
    if (document) setEdited((old) => new Set([...old, 'document']));
  }, [document]);

  useEffect(() => {
    if (title && !hidden) {
      AccessibilityInfo.announceForAccessibility(`Étape ${index + 1} sur ${total}. ${title}`);
    }
  }, [title, index, total, hidden]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  });

  function back() {
    if (submitting) return;
    if (index < 0) onBack();
    else setIndex(index - 1);
  }

  function change(next: Partial<SignUpValues>) {
    setValues((old) => ({ ...old, ...next }));
    setEdited((old) => new Set([...old, ...(Object.keys(next) as SignUpField[])]));
  }

  if (hidden) return null;
  if (!role || !step) {
    return (
      <RoleStep
        role={role}
        testOnly={testOnly}
        onBack={onBack}
        onContinue={(choice) => {
          setRole(choice);
          setIndex(0);
        }}
      />
    );
  }

  const local = checked === step ? signUpProblems(step, role, values, !!document) : {};
  const server = error && !submitting ? signUpProblem(error) : undefined;
  const serverStep = server?.step ?? 'account';
  const shown = server && serverStep === step ? server : undefined;
  const problems =
    shown?.field && !edited.has(shown.field) ? { [shown.field]: shown.message, ...local } : local;

  function advance() {
    if (submitting || !role || !step) return;
    setChecked(step);
    if (Object.keys(signUpProblems(step, role, values, !!document)).length) return;
    if (index < total - 1) setIndex(index + 1);
    else onSubmit(role, values);
  }

  const shared = { role, values, problems, disabled: submitting, onChange: change };
  const last = index === total - 1;
  return (
    <DeskPage
      // Chaque étape s'ouvre en haut de sa page.
      key={step}
      scene={step === 'practice' && volunteer ? 'basket' : scenes[step]}
      heading={`Étape ${index + 1} sur ${total}`}
      step={{ current: index + 1, total }}
      onBack={back}
      backDisabled={submitting}
    >
      <ProText variant="title">{title}</ProText>
      {step === 'identity' ? <IdentityStep {...shared} /> : null}
      {step === 'practice' ? <PracticeStep {...shared} /> : null}
      {step === 'document' ? (
        <DocumentStep
          {...shared}
          document={document}
          onPickDocument={onPickDocument}
          onRemoveDocument={onRemoveDocument}
        />
      ) : null}
      {step === 'account' ? <AccountStep {...shared} /> : null}
      {shown && !shown.field ? <Notice message={shown.message} /> : null}
      {Object.keys(local).length ? (
        <Notice message="Corrigez les champs signalés pour continuer." />
      ) : null}
      <Button
        label={last ? (submitting ? 'Envoi en cours' : 'Envoyer mon dossier') : 'Continuer'}
        loading={submitting}
        onPress={advance}
      />
    </DeskPage>
  );
}
