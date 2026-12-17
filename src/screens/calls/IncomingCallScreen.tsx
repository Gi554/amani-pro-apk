import { ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, DeskScene, Monogram, Notice, ProText, useBack } from '../../components';
import { spacing, TableSurface, useTheme } from '../../theme';
import { mediaLabel, personName, problems } from './roomMessages';
import type { Media } from './roomRules';
import { Wave } from './Wave';

export interface IncomingCallScreenProps {
  media: Media;
  /** Pseudonyme de la personne suivie. */
  name?: string;
  /** Par exemple « Séance de 10 h 30 ». */
  detail?: string;
  /** Réponse en cours d'envoi. */
  answering?: 'accept' | 'reject';
  /** La réponse n'a pas été confirmée. */
  failed?: boolean;
  onAnswer: () => void;
  onDecline: () => void;
}

const stay = () => undefined;

/** Appel reçu pendant que l'application est ouverte. Répondre n'ouvre ni le micro ni la caméra. */
export function IncomingCallScreen(props: IncomingCallScreenProps) {
  // Le retour du téléphone ne refuse pas un appel par erreur.
  useBack(stay);
  return (
    <TableSurface>
      <Incoming {...props} />
    </TableSurface>
  );
}

function Incoming({
  media,
  name,
  detail,
  answering,
  failed = false,
  onAnswer,
  onDecline,
}: IncomingCallScreenProps) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          gap: spacing.sm,
          paddingTop: top + spacing.xl,
          paddingHorizontal: spacing.gutter,
        }}
      >
        <ProText variant="reading" color="inkMuted" accessibilityLiveRegion="assertive">
          {mediaLabel[media]}
        </ProText>
        <View
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
        >
          <Wave width={64} />
          <Monogram pseudonym={name} size={112} />
          <Wave width={64} />
        </View>
        <ProText variant="title" align="center">
          {personName(name)}
        </ProText>
        {detail ? (
          <ProText color="inkMuted" align="center">
            {detail}
          </ProText>
        ) : null}
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{
            flexGrow: 1,
            alignSelf: 'stretch',
            minHeight: 160,
            maxHeight: 300,
            marginTop: 'auto',
            marginHorizontal: -spacing.gutter,
            overflow: 'hidden',
          }}
        >
          <DeskScene name="incoming" />
        </View>
      </ScrollView>
      <View style={{ gap: spacing.sm, padding: spacing.gutter, paddingBottom: spacing.lg + bottom }}>
        {failed ? (
          <Notice message={problems.answer} />
        ) : (
          <ProText color="inkMuted" align="center">
            Votre micro et votre caméra resteront coupés.
          </ProText>
        )}
        <Button
          label="Répondre"
          icon={media === 'video' ? 'video' : 'phone'}
          loading={answering === 'accept'}
          disabled={answering === 'reject'}
          onPress={onAnswer}
        />
        <Button
          variant="outline"
          label="Refuser"
          loading={answering === 'reject'}
          disabled={answering === 'accept'}
          onPress={onDecline}
        />
      </View>
    </View>
  );
}
