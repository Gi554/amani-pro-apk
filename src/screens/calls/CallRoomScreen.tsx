import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  ConfirmPanel,
  DeskPage,
  Icon,
  Monogram,
  Notice,
  ProText,
  TextLink,
  useBack,
} from '../../components';
import { PageSurface, radii, spacing, TableSurface, useTheme } from '../../theme';
import { duration, spokenDuration } from '../messages/chatRules';
import { DeviceToggle } from './DeviceToggle';
import {
  mediaLabel,
  outside,
  personName,
  phaseLabel,
  problems,
  type RoomProblem,
} from './roomMessages';
import {
  canToggle,
  inRoom,
  spokenLength,
  type Device,
  type Media,
  type RoomPhase,
} from './roomRules';
import { Wave } from './Wave';

export interface CallRoomScreenProps {
  media: Media;
  /** À calculer avec `nextPhase`. */
  phase: RoomPhase;
  /** Pseudonyme de la personne suivie. */
  name?: string;
  /** Par exemple « Séance de 10 h 30 ». */
  detail?: string;
  /** Ce qui est réellement ouvert sur ce téléphone. */
  local: Record<Device, boolean>;
  /** Micro ou caméra en train de changer. */
  switching?: Device;
  /** Image reçue. Absente, les initiales prennent sa place. */
  remoteView?: ReactNode;
  /** Votre image, quand la caméra est ouverte. */
  localView?: ReactNode;
  problem?: RoomProblem;
  /** Retour dans la salle en cours. */
  rejoining?: boolean;
  onJoin: () => void;
  onToggle: (device: Device) => void;
  onRejoin: () => void;
  /** Quitte sur ce téléphone seulement. Ne ferme jamais la séance. */
  onLeave: () => void;
  /** Termine la séance pour les deux. Appelé après la confirmation à l'écran. */
  onFinish: () => void;
  onOpenSettings?: () => void;
  onWrite?: () => void;
}

type Asking = 'leave' | 'finish';

/** Votre image, dans le coin de la salle. */
const TILE = { width: 88, height: 118 } as const;

export function CallRoomScreen(props: CallRoomScreenProps) {
  const { phase, onLeave } = props;
  const [asking, setAsking] = useState<Asking>();
  const elapsed = useElapsed(phase);
  // Un changement d'état referme la question : la réponse ne porterait plus sur la même chose.
  const open = inRoom(phase);
  const joined = canToggle(phase);
  useEffect(() => setAsking(undefined), [open, joined]);

  const back = useCallback(() => {
    if (phase === 'closing') return;
    if (asking === 'finish') setAsking('leave');
    else if (asking) setAsking(undefined);
    else if (open) setAsking('leave');
    else onLeave();
  }, [phase, asking, open, onLeave]);
  useBack(back);

  if (!open) return <Outside {...props} elapsed={elapsed} />;
  return (
    <TableSurface>
      <Room {...props} elapsed={elapsed} asking={asking} onAsk={setAsking} />
    </TableSurface>
  );
}

/** Temps passé depuis la première connexion. S'arrête à la fin de l'appel, pas pendant une coupure. */
function useElapsed(phase: RoomPhase): number | undefined {
  const [start, setStart] = useState<number>();
  const [now, setNow] = useState(0);
  const running = canToggle(phase) || phase === 'paused' || phase === 'closing';
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    setStart((value) => value ?? Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => {
      clearInterval(timer);
      tick();
    };
  }, [running]);
  return start === undefined ? undefined : Math.max(0, now - start);
}

type Shared = CallRoomScreenProps & { elapsed?: number };

function Outside({
  media,
  phase,
  name,
  detail,
  problem,
  rejoining = false,
  elapsed,
  onJoin,
  onRejoin,
  onLeave,
  onOpenSettings,
  onWrite,
}: Shared) {
  const ready = phase === 'ready';
  const paused = phase === 'paused';
  const text =
    phase in outside
      ? outside[phase as keyof typeof outside]
      : {
          title: 'Avant d’entrer',
          message:
            'Votre micro et votre caméra sont coupés. Vous les ouvrirez dans la salle, au moment de votre choix.',
        };
  const kind = mediaLabel[media];
  const length = elapsed === undefined || paused ? '' : `Durée : ${spokenLength(elapsed)}`;
  return (
    <DeskPage
      plain
      scene={phase === 'finished' ? 'finished' : 'call'}
      onBack={ready ? onLeave : undefined}
      heading={ready ? 'Téléconsultation' : undefined}
    >
      <View accessibilityLiveRegion="polite" style={{ gap: spacing.xs }}>
        <ProText variant="title">{text.title}</ProText>
        <ProText variant="reading" color="inkMuted">
          {text.message}
        </ProText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Monogram pseudonym={name} />
        <View accessible style={{ flex: 1 }}>
          <ProText variant="bodyStrong">{personName(name)}</ProText>
          <ProText color="inkMuted">{detail ? `${detail}, ${kind.toLowerCase()}` : kind}</ProText>
          {length ? <ProText color="inkMuted">{length}</ProText> : null}
        </View>
      </View>
      {problem ? <Problem problem={problem} onOpenSettings={onOpenSettings} /> : null}
      <View style={{ gap: spacing.sm }}>
        {ready ? <Button label="Entrer dans la salle" onPress={onJoin} /> : null}
        {paused ? (
          <Button label="Revenir dans la salle" loading={rejoining} onPress={onRejoin} />
        ) : null}
        {ready ? null : (
          <Button
            variant={paused ? 'outline' : 'primary'}
            label={paused ? 'Quitter l’appel' : 'Retour à l’agenda'}
            disabled={rejoining}
            onPress={onLeave}
          />
        )}
        {!ready && onWrite ? (
          <Button
            variant="outline"
            icon="talk"
            label="Écrire un message"
            disabled={rejoining}
            onPress={onWrite}
          />
        ) : null}
      </View>
    </DeskPage>
  );
}

type RoomProps = Shared & { asking?: Asking; onAsk: (asking?: Asking) => void };

function Room({
  media,
  phase,
  name,
  detail,
  local,
  switching,
  remoteView,
  localView,
  problem,
  elapsed,
  asking,
  onAsk,
  onToggle,
  onLeave,
  onFinish,
  onOpenSettings,
}: RoomProps) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const closing = phase === 'closing';
  const joined = canToggle(phase);
  // La question prend la place : la vignette recouvrirait le texte.
  const ownTile = media === 'video' && joined && !asking;
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <StatusBar barStyle="light-content" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingTop: top + spacing.sm,
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.gutter,
        }}
      >
        <View style={{ flex: 1 }}>
          <ProText variant="bodyStrong" accessibilityRole="header">
            {personName(name)}
          </ProText>
          <ProText variant="caption" color="inkMuted" accessibilityLiveRegion="polite">
            {phase === 'connected' && detail ? detail : phaseLabel[phase]}
          </ProText>
        </View>
        {elapsed === undefined ? null : (
          <ProText
            variant="heading"
            accessibilityRole="text"
            accessibilityLabel={`Durée, ${spokenDuration(elapsed)}`}
          >
            {duration(elapsed)}
          </ProText>
        )}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.gutter }}
      >
        <View
          style={{
            flexGrow: 1,
            minHeight: 240,
            overflow: 'hidden',
            borderRadius: radii.page,
            backgroundColor: colors.surface,
          }}
        >
          {joined && remoteView ? (
            <View
              accessible
              accessibilityLabel={`Image de ${personName(name)}`}
              style={StyleSheet.absoluteFill}
            >
              {remoteView}
            </View>
          ) : (
            <View
              style={{
                flexGrow: 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.md,
                padding: spacing.md,
                paddingBottom: ownTile ? TILE.height + spacing.lg : spacing.md,
              }}
            >
              <Monogram pseudonym={name} size={112} />
              <Wave width={132} />
              <ProText color="inkMuted" align="center">
                {!joined
                  ? phaseLabel[phase]
                  : media === 'video'
                    ? 'Pas d’image pour l’instant'
                    : mediaLabel.audio}
              </ProText>
            </View>
          )}
          {ownTile ? (
            <View
              accessible
              accessibilityLabel={local.video ? 'Votre image' : 'Votre caméra est coupée'}
              style={{
                position: 'absolute',
                right: spacing.sm,
                bottom: spacing.sm,
                ...TILE,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                borderRadius: radii.button,
                backgroundColor: colors.paper,
              }}
            >
              {local.video && localView ? (
                <View style={StyleSheet.absoluteFill}>{localView}</View>
              ) : (
                <>
                  <Icon name="videoOff" />
                  <ProText variant="tab" maxFontSizeMultiplier={1.2}>
                    Vous
                  </ProText>
                </>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
      {asking ? (
        <PageSurface>
          <Question
            asking={asking}
            joined={joined}
            onAsk={onAsk}
            onLeave={onLeave}
            onFinish={onFinish}
          />
        </PageSurface>
      ) : (
        <View
          style={{
            gap: spacing.md,
            paddingTop: spacing.md,
            paddingHorizontal: spacing.gutter,
            paddingBottom: spacing.md + bottom,
          }}
        >
          {problem ? <Problem problem={problem} onOpenSettings={onOpenSettings} /> : null}
          {joined ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: spacing.md,
              }}
            >
              {(media === 'video' ? (['audio', 'video'] as const) : (['audio'] as const)).map(
                (device) => (
                  <DeviceToggle
                    key={device}
                    device={device}
                    on={local[device]}
                    busy={switching === device}
                    disabled={!!switching && switching !== device}
                    onPress={() => onToggle(device)}
                  />
                ),
              )}
            </View>
          ) : null}
          <Button
            label={closing ? 'Fin de la séance' : 'Quitter l’appel'}
            loading={closing}
            onPress={() => onAsk('leave')}
          />
        </View>
      )}
    </View>
  );
}

interface QuestionProps {
  asking: Asking;
  joined: boolean;
  onAsk: (asking?: Asking) => void;
  onLeave: () => void;
  onFinish: () => void;
}

/** Quitter et terminer sont deux gestes distincts. Terminer demande une confirmation de plus. */
function Question({ asking, joined, onAsk, onLeave, onFinish }: QuestionProps) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{
        flexGrow: 0,
        maxHeight: '70%',
        marginTop: spacing.sm,
        borderTopLeftRadius: radii.page,
        borderTopRightRadius: radii.page,
        backgroundColor: colors.paper,
      }}
      contentContainerStyle={{
        gap: spacing.sm,
        padding: spacing.gutter,
        paddingBottom: spacing.md + bottom,
      }}
    >
      {asking === 'finish' ? (
        <ConfirmPanel
          title="Terminer la séance ?"
          message="L’appel s’arrête aussi pour la personne, et la séance est enregistrée comme terminée."
          confirmLabel="Oui, terminer"
          onConfirm={onFinish}
          onCancel={() => onAsk('leave')}
        />
      ) : (
        <>
          <View accessibilityLiveRegion="polite" style={{ gap: spacing.xs }}>
            <ProText variant="title">Quitter l’appel ?</ProText>
            <ProText variant="reading" color="inkMuted">
              La séance reste ouverte. Vous la retrouverez dans votre agenda.
            </ProText>
          </View>
          <Button label="Quitter l’appel" onPress={onLeave} />
          {joined ? (
            <Button
              variant="outline"
              label="Terminer la séance"
              onPress={() => onAsk('finish')}
            />
          ) : null}
          <TextLink align="center" label="Rester" onPress={() => onAsk(undefined)} />
        </>
      )}
    </ScrollView>
  );
}

function Problem({
  problem,
  onOpenSettings,
}: {
  problem: RoomProblem;
  onOpenSettings?: () => void;
}) {
  return (
    <Notice
      message={problems[problem]}
      action={
        problem === 'permission' && onOpenSettings
          ? { label: 'Ouvrir les réglages', onPress: onOpenSettings }
          : undefined
      }
    />
  );
}
