import { ActivityIndicator, View } from 'react-native';
import { Button, DeskPage, ProText } from '../../components';
import { sizes, spacing, useTheme } from '../../theme';

export interface OpeningScreenProps {
  /** La session enregistrée n'a pas pu être lue. */
  failed?: boolean;
  onRetry: () => void;
}

/** Le temps de lire la session enregistrée sur le téléphone. */
export function OpeningScreen({ failed = false, onRetry }: OpeningScreenProps) {
  return (
    <DeskPage scene="work">
      {failed ? (
        <>
          <ProText variant="title">Ouverture impossible</ProText>
          <ProText variant="reading" color="inkMuted">
            La session enregistrée sur ce téléphone n’a pas pu être lue.
          </ProText>
          <Button label="Réessayer" onPress={onRetry} />
        </>
      ) : (
        <Opening />
      )}
    </DeskPage>
  );
}

function Opening() {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Ouverture de votre espace"
      accessibilityState={{ busy: true }}
      style={{
        minHeight: sizes.button,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}
    >
      <ActivityIndicator color={colors.action} />
      <ProText variant="reading" style={{ flex: 1 }}>
        Ouverture de votre espace
      </ProText>
    </View>
  );
}
