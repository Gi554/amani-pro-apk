import { useState } from 'react';
import { View } from 'react-native';
import { Button, Notice, PlainPage, ProText, RoleCard } from '../../components';
import { spacing } from '../../theme';
import type { SignUpRole } from './signUpRules';

export interface RoleStepProps {
  role?: SignUpRole;
  testOnly?: boolean;
  onContinue: (role: SignUpRole) => void;
  onBack: () => void;
}

export function RoleStep({ role, testOnly = false, onContinue, onBack }: RoleStepProps) {
  const [choice, setChoice] = useState(role);
  const [checked, setChecked] = useState(false);
  return (
    <PlainPage heading="Créer un compte" onBack={onBack}>
      <ProText variant="title">{'Comment\naccompagnez-vous ?'}</ProText>
      {testOnly ? (
        <Notice
          icon="lock"
          message="Préversion : utilisez uniquement des informations et des documents fictifs."
        />
      ) : null}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Comment accompagnez-vous ?"
        style={{ gap: spacing.sm }}
      >
        <RoleCard
          art="professional"
          title="Professionnel de santé mentale"
          description="Psychologue, psychiatre, thérapeute"
          selected={choice === 'PROFESSIONAL'}
          onPress={() => setChoice('PROFESSIONAL')}
        />
        <RoleCard
          art="spiritual"
          title="Référent spirituel"
          description="Écoute et accompagnement spirituel"
          selected={choice === 'VOLUNTEER'}
          onPress={() => setChoice('VOLUNTEER')}
        />
      </View>
      {checked && !choice ? <Notice message="Choisissez votre profil pour continuer." /> : null}
      <Button
        label="Continuer"
        onPress={() => {
          setChecked(true);
          if (choice) onContinue(choice);
        }}
      />
    </PlainPage>
  );
}
