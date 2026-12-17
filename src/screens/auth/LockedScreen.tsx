import { Button, DeskPage, ProText, TextLink } from '../../components';
import { AuthNotice } from './AuthNotice';
import type { AuthError } from './authErrors';

export interface LockedScreenProps {
  unlocking?: boolean;
  error?: AuthError;
  onUnlock: () => void;
  /** Ferme la session enregistrée, puis revient à la connexion. */
  onChangeAccount: () => void;
}

export function LockedScreen({
  unlocking = false,
  error,
  onUnlock,
  onChangeAccount,
}: LockedScreenProps) {
  return (
    <DeskPage scene="locked">
      <ProText variant="title">Espace verrouillé</ProText>
      <ProText variant="reading" color="inkMuted">
        Utilisez votre empreinte, votre visage ou le code de ce téléphone.
      </ProText>
      <AuthNotice error={error} />
      <Button
        label={unlocking ? 'Déverrouillage en cours' : 'Déverrouiller'}
        loading={unlocking}
        onPress={onUnlock}
      />
      <TextLink
        label="Se connecter avec un autre compte"
        align="center"
        disabled={unlocking}
        onPress={onChangeAccount}
      />
    </DeskPage>
  );
}
