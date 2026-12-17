import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Icon,
  MenuRow,
  Monogram,
  Notice,
  ProText,
  TextLink,
  useBack,
  useNow,
} from '../../components';
import { borders, radii, spacing, useTheme } from '../../theme';
import { ago } from '../day/dayRules';
import {
  alertErrorMessage,
  alertName,
  confirmText,
  standingText,
  type AlertError,
} from './alertMessages';
import {
  isUrgent,
  nextStanding,
  type AlertDesk,
  type AlertStanding,
  type DistressAlert,
} from './alertRules';

export interface AlertScreenProps {
  /** Alerte ouverte. À garder telle quelle quand elle quitte la liste. */
  alert: DistressAlert;
  /** Dernière lecture, avec la réponse du serveur à une prise en charge. */
  desk?: AlertDesk;
  /** Demande en cours. Bloque les autres actions. */
  busy?: 'accept' | 'check';
  error?: AlertError;
  /** Appelé après la confirmation à l'écran. */
  onAccept: () => void;
  /** Relit les alertes. Ne prend rien en charge. */
  onCheck: () => void;
  onWrite?: () => void;
  onCall?: () => void;
  onOpenFile?: () => void;
  onBack: () => void;
}

/** Une alerte de détresse, de sa lecture à la réponse du serveur. */
export function AlertScreen(props: AlertScreenProps) {
  // Une autre alerte repart de zéro : aucun état ne passe de l'une à l'autre.
  return <OpenAlert key={props.alert.id} {...props} />;
}

function OpenAlert({
  alert,
  desk,
  busy,
  error,
  onAccept,
  onCheck,
  onWrite,
  onCall,
  onOpenFile,
  onBack,
}: AlertScreenProps) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const now = useNow();
  const [known, setKnown] = useState<AlertStanding>('pending');
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [asking, setAsking] = useState(false);
  const standing = nextStanding(known, desk, alert.id);
  if (standing !== known) setKnown(standing);

  const confirming = asking && standing === 'pending';
  const leave = useCallback(() => {
    if (busy === 'accept') return;
    if (confirming) setAsking(false);
    else onBack();
  }, [busy, confirming, onBack]);
  useBack(leave);

  const text = standingText[standing];
  const pending = standing === 'pending';
  // La liste a bougé : relire avant de proposer une réponse.
  const stale = pending && error === 'alert-refresh';
  const reach = standing === 'mine' || standing === 'unsure';
  return (
    <ScrollView
      ref={page}
      // Avec un grand texte, la question s'ouvre sous le bord de l'écran.
      onContentSizeChange={() => {
        if (confirming) page.current?.scrollToEnd({ animated: false });
      }}
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <Heading
        title={text.title}
        urgent={isUrgent(standing)}
        // Pas de coche : une alerte expirée n'a reçu aucune réponse.
        icon={isUrgent(standing) ? 'alert' : standing === 'gone' ? 'bell' : 'check'}
      />
      <View
        style={{
          flexGrow: 1,
          gap: spacing.md,
          paddingTop: spacing.lg,
          paddingHorizontal: spacing.gutter,
          paddingBottom: spacing.lg + bottom,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Monogram pseudonym={alert.label} />
          <View accessible style={{ flex: 1 }}>
            <ProText variant="heading" accessibilityRole="text">
              {alertName(alert.label)}
            </ProText>
            <ProText color="inkMuted">{`Alerte envoyée ${ago(alert.time, now)}`}</ProText>
          </View>
        </View>
        {pending && alert.escalated ? (
          <View
            accessible
            style={{
              paddingVertical: spacing.sm,
              borderTopWidth: borders.line,
              borderBottomWidth: borders.line,
              borderColor: colors.line,
            }}
          >
            <ProText variant="bodyStrong">Alerte transmise</ProText>
            <ProText color="inkMuted">Un premier accompagnant n’a pas encore répondu.</ProText>
          </View>
        ) : null}
        {confirming ? null : <ProText variant="reading">{text.message}</ProText>}
        {error ? <Notice message={alertErrorMessage(error)} /> : null}

        {reach ? (
          <View style={{ gap: spacing.sm }}>
            {onCall ? <Button icon="phone" label="Appeler" disabled={!!busy} onPress={onCall} /> : null}
            {onWrite ? <Button
              variant={onCall ? 'outline' : 'primary'}
              icon="talk"
              label="Écrire"
              disabled={!!busy}
              onPress={onWrite}
            /> : <Notice message="Conversation indisponible. Le destinataire n’a pas pu être vérifié." />}
            {onOpenFile ? (
              <MenuRow
                icon="person"
                label="Voir son dossier"
                detail="Seulement ce qui est partagé avec vous"
                onPress={onOpenFile}
              />
            ) : null}
          </View>
        ) : null}

        {/* Les réponses restent en bas, sous le pouce. */}
        <View style={{ flexGrow: 1, justifyContent: 'flex-end', gap: spacing.sm }}>
          {confirming ? (
            <View
              accessibilityLiveRegion="polite"
              style={{
                gap: spacing.sm,
                padding: spacing.md,
                borderRadius: radii.page,
                borderWidth: borders.control,
                borderColor: colors.alert,
              }}
            >
              <ProText variant="heading">{confirmText.title}</ProText>
              <ProText>{confirmText.message}</ProText>
              <Button
                variant="alert"
                label="Oui, je réponds"
                loading={busy === 'accept'}
                disabled={busy === 'check'}
                onPress={() => {
                  setAsking(false);
                  onAccept();
                }}
              />
              <Button variant="outline" label="Retour" disabled={!!busy} onPress={leave} />
            </View>
          ) : pending && !stale ? (
            <Button
              variant="alert"
              label={busy === 'accept' ? 'Envoi de votre réponse' : 'Prendre en charge'}
              loading={busy === 'accept'}
              disabled={busy === 'check'}
              onPress={() => setAsking(true)}
            />
          ) : stale || standing === 'unknown' ? (
            <Button
              variant="alert"
              label="Vérifier maintenant"
              loading={busy === 'check'}
              disabled={busy === 'accept'}
              onPress={onCheck}
            />
          ) : null}
          {standing === 'other' || standing === 'gone' ? (
            <Button label="Retour aux alertes" onPress={leave} />
          ) : confirming ? null : (
            <TextLink
              align="center"
              label="Retour aux alertes"
              disabled={busy === 'accept'}
              onPress={leave}
            />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

interface HeadingProps {
  title: string;
  urgent: boolean;
  icon: 'alert' | 'bell' | 'check';
}

function Heading({ title, urgent, icon }: HeadingProps) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        gap: spacing.md,
        paddingTop: top + spacing.lg,
        paddingHorizontal: spacing.gutter,
        paddingBottom: spacing.lg,
        backgroundColor: urgent ? colors.alert : colors.table,
      }}
    >
      <StatusBar barStyle="light-content" />
      <Icon
        name={icon}
        size={48}
        color={urgent ? colors.onAlert : colors.onTable}
      />
      <View accessibilityLiveRegion="assertive">
        <ProText variant="alert" accessibilityRole="header" color={urgent ? 'onAlert' : 'onTable'}>
          {title}
        </ProText>
      </View>
    </View>
  );
}
