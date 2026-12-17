import { useCallback, useState } from 'react';
import { Button, DeskPage, ProText, TextField, useBack } from '../../components';
import { AuthNotice } from './AuthNotice';
import { authErrorMessage, type AuthError } from './authErrors';
import { isEmail } from './validation';

export interface ForgotPasswordScreenProps {
  initialEmail?: string;
  submitting?: boolean;
  error?: AuthError;
  onSubmit: (email: string) => void;
  onBack: () => void;
}

export function ForgotPasswordScreen({
  initialEmail = '',
  submitting = false,
  error,
  onSubmit,
  onBack,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState(initialEmail);
  const [checked, setChecked] = useState(false);

  function submit() {
    if (submitting) return;
    setChecked(true);
    if (isEmail(email)) onSubmit(email.trim());
  }

  // Le bouton retour d'Android suit la flèche, sinon il fermerait l'application.
  const back = useCallback(() => {
    if (!submitting) onBack();
  }, [submitting, onBack]);
  useBack(back);

  return (
    <DeskPage scene="key" onBack={onBack} backDisabled={submitting}>
      <ProText variant="title">Mot de passe oublié</ProText>
      <ProText variant="reading" color="inkMuted">
        Si un compte existe pour cette adresse, un code à 6 chiffres y sera envoyé.
      </ProText>
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        error={
          (checked && !isEmail(email)) || error === 'email' ? authErrorMessage('email') : undefined
        }
        disabled={submitting}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={submit}
      />
      <AuthNotice error={error} except={['email']} />
      <Button
        label={submitting ? 'Envoi en cours' : 'Recevoir un code'}
        loading={submitting}
        onPress={submit}
      />
    </DeskPage>
  );
}
