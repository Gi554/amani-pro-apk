import {
  ChoiceField,
  DocumentField,
  LanguageField,
  type PickedDocument,
  ProText,
  splitLanguages,
  TextField,
} from '../../components';
import type { SignUpProblems, SignUpRole, SignUpValues } from './signUpRules';

export interface StepProps {
  role: SignUpRole;
  values: SignUpValues;
  problems: SignUpProblems;
  disabled: boolean;
  onChange: (change: Partial<SignUpValues>) => void;
}

const genders = [
  { value: 'FEMALE', label: 'Féminin' },
  { value: 'MALE', label: 'Masculin' },
] as const;

export function IdentityStep({ values, problems, disabled, onChange }: StepProps) {
  return (
    <>
      <TextField
        label="Prénom"
        value={values.firstName}
        onChangeText={(firstName) => onChange({ firstName })}
        error={problems.firstName}
        disabled={disabled}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={150}
      />
      <TextField
        label="Nom"
        value={values.lastName}
        onChangeText={(lastName) => onChange({ lastName })}
        error={problems.lastName}
        disabled={disabled}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={150}
      />
      <ChoiceField
        label="Genre"
        options={genders}
        value={values.gender}
        onChange={(gender) => onChange({ gender })}
        error={problems.gender}
        disabled={disabled}
      />
      <TextField
        label="Pays"
        value={values.country}
        onChangeText={(country) => onChange({ country })}
        error={problems.country}
        disabled={disabled}
        autoCapitalize="words"
        maxLength={100}
      />
      <TextField
        label="Fuseau horaire"
        hint="Celui de vos créneaux. Par exemple Africa/Porto-Novo."
        value={values.timezone}
        onChangeText={(timezone) => onChange({ timezone })}
        error={problems.timezone}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </>
  );
}

export function PracticeStep({ role, values, problems, disabled, onChange }: StepProps) {
  return (
    <>
      {role === 'PROFESSIONAL' ? (
        <>
          <TextField
            label="Spécialité"
            placeholder="Psychologie clinique"
            value={values.specialty}
            onChangeText={(specialty) => onChange({ specialty })}
            error={problems.specialty}
            disabled={disabled}
            maxLength={255}
          />
          <TextField
            label="Années d’expérience"
            value={values.years}
            onChangeText={(years) => onChange({ years: years.replace(/\D/g, '') })}
            error={problems.years}
            disabled={disabled}
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      ) : (
        <>
          <TextField
            label="Pourquoi souhaitez-vous accompagner ?"
            hint="30 caractères au minimum. Lu par l’équipe Amani."
            value={values.motivation}
            onChangeText={(motivation) => onChange({ motivation })}
            error={problems.motivation}
            disabled={disabled}
            multiline
          />
          <TextField
            label="Quand êtes-vous disponible ?"
            placeholder="Soirs de semaine et samedi matin"
            value={values.availability}
            onChangeText={(availability) => onChange({ availability })}
            error={problems.availability}
            disabled={disabled}
          />
        </>
      )}
      <LanguageField
        label="Langues parlées"
        hint="Celles dans lesquelles vous pouvez accompagner une personne."
        value={splitLanguages(values.languages)}
        onChange={(languages) => onChange({ languages: languages.join(', ') })}
        error={problems.languages}
        disabled={disabled}
      />
      <TextField
        label="Présentation"
        hint={
          role === 'PROFESSIONAL'
            ? '30 caractères au minimum. Les patients la liront sur votre profil.'
            : '30 caractères au minimum. Elle sera lue sur votre profil.'
        }
        value={values.bio}
        onChangeText={(bio) => onChange({ bio })}
        error={problems.bio}
        disabled={disabled}
        multiline
      />
    </>
  );
}

export interface DocumentStepProps extends StepProps {
  document?: PickedDocument;
  onPickDocument: () => void;
  onRemoveDocument: () => void;
}

export function DocumentStep({
  role,
  values,
  problems,
  disabled,
  onChange,
  document,
  onPickDocument,
  onRemoveDocument,
}: DocumentStepProps) {
  return (
    <>
      <ProText variant="reading" color="inkMuted">
        {role === 'PROFESSIONAL'
          ? 'Un diplôme ou une attestation. L’équipe Amani le vérifie avant d’ouvrir votre compte. Vous pourrez en ajouter d’autres ensuite.'
          : 'Vous pouvez joindre un diplôme ou une attestation. Sans document, passez à la suite.'}
      </ProText>
      <DocumentField
        label={role === 'PROFESSIONAL' ? 'Document' : 'Document facultatif'}
        document={document}
        onPick={onPickDocument}
        onRemove={onRemoveDocument}
        hint="PDF, Word, texte ou image, 10 Mo au maximum."
        error={problems.document}
        disabled={disabled}
      />
      {document ? (
        <TextField
          label="Intitulé du document"
          hint="Facultatif. Par exemple Diplôme de psychologie."
          value={values.title}
          onChangeText={(title) => onChange({ title })}
          disabled={disabled}
          maxLength={100}
        />
      ) : null}
    </>
  );
}

export function AccountStep({ values, problems, disabled, onChange }: StepProps) {
  return (
    <>
      <TextField
        label="E-mail"
        hint="Un code de confirmation y sera envoyé."
        value={values.email}
        onChangeText={(email) => onChange({ email })}
        error={problems.email}
        disabled={disabled}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <TextField
        label="Téléphone"
        hint="Avec l’indicatif. Par exemple +229."
        value={values.phone}
        onChangeText={(phone) => onChange({ phone })}
        error={problems.phone}
        disabled={disabled}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <TextField
        label="Mot de passe"
        password
        hint="8 caractères au minimum."
        value={values.password}
        onChangeText={(password) => onChange({ password })}
        error={problems.password}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />
      <TextField
        label="Confirmer le mot de passe"
        password
        value={values.confirmation}
        onChangeText={(confirmation) => onChange({ confirmation })}
        error={problems.confirmation}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />
    </>
  );
}
