import { Animated } from 'react-native';
import Svg from 'react-native-svg';
import { useArrival } from '../motion/useArrival';
import {
  Binder,
  Armchair,
  Basket,
  Bubble,
  Calabash,
  Calendar,
  Clock,
  ClosedNotebook,
  Coin,
  Cup,
  DeskBell,
  Envelope,
  Flag,
  Folder,
  Gathering,
  Glasses,
  Headphones,
  Key,
  Magnifier,
  Memo,
  Microphone,
  Notebook,
  Pen,
  Phone,
  Photo,
  Plant,
  Player,
  Receipt,
  Sheet,
  SideTable,
  Sprig,
  Suitcase,
  Unplugged,
} from './objects';

const scenes = {
  /** Le carnet ouvert : une journée qui commence. */
  work: (
    <>
      <Sprig x={28} y={122} scale={0.8} rotate={-22} />
      <Notebook x={212} y={152} scale={1.05} rotate={-9} />
      <Cup x={374} y={62} scale={0.85} rotate={30} />
      <Pen x={352} y={212} scale={0.9} rotate={24} />
      <Glasses x={92} y={246} scale={0.9} rotate={16} />
    </>
  ),
  /** Un message arrive avec un code. */
  code: (
    <>
      <Glasses x={84} y={160} scale={0.9} rotate={-12} />
      <Phone x={206} y={140} scale={1.1} rotate={7} />
      <Pen x={322} y={130} scale={1} rotate={-26} />
      <Sprig x={392} y={220} scale={0.75} rotate={20} />
    </>
  ),
  /** La clé du mot de passe. */
  key: (
    <>
      <Cup x={56} y={96} scale={0.8} rotate={200} />
      <Notebook x={226} y={176} scale={0.95} rotate={6} />
      <Key x={204} y={142} scale={1.35} rotate={-18} />
      <Pen x={372} y={110} scale={0.9} rotate={18} />
    </>
  ),
  /** Le carnet est refermé. */
  locked: (
    <>
      <Sprig x={52} y={180} scale={0.9} rotate={-18} />
      <ClosedNotebook x={206} y={138} scale={1} rotate={-8} />
      <Key x={336} y={196} scale={0.95} rotate={-34} />
      <Cup x={366} y={62} scale={0.75} rotate={20} />
    </>
  ),
  /** Une fiche à remplir. */
  form: (
    <>
      <Cup x={70} y={110} scale={0.85} rotate={150} />
      <Sheet x={206} y={150} scale={1.1} rotate={-5} />
      <Pen x={310} y={130} scale={1} rotate={26} />
      <Sprig x={388} y={200} scale={0.8} rotate={22} />
    </>
  ),
  /** Des diplômes prêts à être lus. */
  diplomas: (
    <>
      <Sprig x={34} y={140} scale={0.8} rotate={-20} />
      <Sheet x={150} y={122} scale={0.92} rotate={-10} sealed />
      <Sheet x={250} y={128} scale={0.92} rotate={7} sealed />
      <Pen x={352} y={120} scale={0.9} rotate={24} />
    </>
  ),
  /** Le van et la calebasse : l'engagement d'un référent. */
  basket: (
    <>
      <Sprig x={48} y={150} scale={0.85} rotate={-20} />
      <Basket x={206} y={136} scale={0.98} />
      <Calabash x={206} y={136} scale={0.86} />
      <Cup x={366} y={140} scale={0.85} rotate={20} />
    </>
  ),
  /** Le dossier est en cours de lecture. */
  review: (
    <>
      <Cup x={64} y={86} scale={0.78} rotate={160} />
      <Sheet x={178} y={134} scale={1.05} rotate={-8} sealed />
      <Magnifier x={240} y={118} scale={1} rotate={-42} />
      <Sprig x={384} y={170} scale={0.8} rotate={18} />
    </>
  ),
  /** Deux tasses et un téléphone : un entretien. */
  interview: (
    <>
      <Cup x={84} y={140} scale={0.9} rotate={150} />
      <Phone x={206} y={132} scale={0.98} rotate={-6} face="call" />
      <Cup x={332} y={122} scale={0.9} rotate={20} />
      <Sprig x={396} y={226} scale={0.7} rotate={30} />
    </>
  ),
  /** Le téléphone posé : une séance à distance. */
  call: (
    <>
      <Glasses x={84} y={176} scale={0.9} rotate={-14} />
      <Phone x={206} y={134} scale={1.08} rotate={-8} face="call" />
      <Cup x={338} y={160} scale={0.85} rotate={24} />
    </>
  ),
  /** Une feuille sans sceau. */
  returned: (
    <>
      <Glasses x={86} y={150} scale={0.9} rotate={-12} />
      <Sheet x={206} y={132} scale={1.02} rotate={-5} />
      <Pen x={308} y={130} scale={1} rotate={26} />
    </>
  ),
  /** La valise est prête : une période bloquée. */
  leave: (
    <>
      <Suitcase x={170} y={128} scale={1.1} rotate={-8} />
      <Calendar x={330} y={110} scale={0.72} rotate={12} />
    </>
  ),
  /** Rien au programme : un moment pour soi. */
  rest: (
    <>
      <Plant x={128} y={112} scale={1.1} />
      <Cup x={288} y={122} scale={1.05} rotate={-20} />
    </>
  ),
  /** Aucun rendez-vous pris. */
  calendar: (
    <>
      <Calendar x={190} y={118} scale={1.02} rotate={-7} />
      <Pen x={304} y={116} scale={1} rotate={24} />
    </>
  ),
  /** Aucun créneau ouvert. */
  hours: (
    <>
      <Clock x={172} y={112} scale={1.16} rotate={-8} />
      <Calendar x={322} y={124} scale={0.7} rotate={10} />
    </>
  ),
  /** Boîte de réception vide. */
  letters: (
    <>
      <Envelope x={136} y={132} scale={0.98} rotate={-12} />
      <Envelope x={278} y={132} scale={1} rotate={8} open />
    </>
  ),
  /** Une conversation qui commence. */
  bubbles: (
    <>
      <Bubble x={142} y={86} scale={1} rotate={-6} />
      <Bubble x={274} y={138} scale={0.98} rotate={5} voice />
    </>
  ),
  /** Un message mis de côté pour la modération. */
  report: (
    <>
      <Bubble x={150} y={130} scale={1.2} rotate={-6} />
      <Flag x={290} y={132} scale={1.04} rotate={8} />
    </>
  ),
  /** Deux fauteuils face à face. */
  seats: (
    <>
      <Armchair x={98} y={112} scale={1.04} rotate={-74} />
      <SideTable x={206} y={110} scale={0.92} />
      <Armchair x={314} y={112} scale={1.04} rotate={74} light />
    </>
  ),
  /** Une personne demande un suivi. */
  request: (
    <>
      <Armchair x={120} y={138} scale={1.12} rotate={-16} />
      <Envelope x={282} y={142} scale={0.98} rotate={10} />
    </>
  ),
  /** Un appel arrive : le téléphone près du fauteuil. */
  incoming: (
    <>
      <Armchair x={110} y={150} scale={1.12} rotate={-20} light />
      <Phone x={270} y={146} scale={1.14} rotate={10} face="call" />
      <Sprig x={384} y={196} scale={0.8} rotate={24} />
    </>
  ),
  /** Rien de partagé dans le dossier. */
  folder: (
    <>
      <Folder x={190} y={114} scale={1.02} rotate={-5} />
      <Glasses x={336} y={132} scale={0.8} rotate={-16} />
    </>
  ),
  /** Aucune alerte : la sonnette se tait. */
  bell: (
    <>
      <DeskBell x={206} y={108} scale={1.18} />
      <Sprig x={76} y={130} scale={0.86} rotate={-24} />
      <Sprig x={338} y={130} scale={0.86} rotate={24} />
    </>
  ),
  /** Aucun paiement pour l'instant. */
  coins: (
    <>
      <Receipt x={150} y={108} scale={0.9} rotate={-8} />
      <Coin x={262} y={82} scale={1} rotate={-10} />
      <Coin x={316} y={126} scale={1.1} rotate={14} />
      <Coin x={244} y={154} scale={0.92} rotate={6} />
    </>
  ),
  /** De l'argent attendu sur le téléphone. */
  transfer: (
    <>
      <Phone x={168} y={122} scale={1.02} rotate={-10} face="call" />
      <Coin x={268} y={84} scale={0.94} rotate={8} />
      <Coin x={306} y={134} scale={1.1} rotate={-12} />
    </>
  ),
  /** Aucun groupe : le cercle attend. */
  gathering: (
    <>
      <Gathering x={178} y={110} scale={1.06} />
      <Cup x={330} y={92} scale={0.72} rotate={14} />
      <Sprig x={66} y={138} scale={0.74} rotate={-22} />
    </>
  ),
  /** Une place libre dans le cercle, une invitation à côté. */
  invite: (
    <>
      <Gathering x={142} y={112} scale={1.04} empty />
      <Envelope x={302} y={112} scale={0.86} rotate={9} />
    </>
  ),
  /** Plusieurs voix autour du même tapis. */
  voices: (
    <>
      <Gathering x={206} y={118} scale={0.86} />
      <Bubble x={84} y={84} scale={0.68} rotate={-7} voice />
      <Bubble x={332} y={124} scale={0.7} rotate={6} />
    </>
  ),
  /** Aucun pense-bête à lire. */
  notes: (
    <>
      <Memo x={112} y={104} scale={1.12} rotate={-10} light />
      <Memo x={212} y={120} scale={1.2} rotate={5} />
      <Pen x={312} y={112} scale={0.96} rotate={26} />
    </>
  ),
  /** Première ressource à partager. */
  media: (
    <>
      <Player x={150} y={84} scale={0.92} rotate={-8} />
      <Microphone x={320} y={92} scale={0.86} rotate={24} />
      <Photo x={58} y={162} scale={0.84} rotate={-14} />
      <Headphones x={216} y={176} scale={0.92} rotate={-6} />
    </>
  ),
  /** Le micro est ouvert. */
  recording: (
    <>
      <Sprig x={58} y={156} scale={0.9} rotate={-20} />
      <Microphone x={208} y={132} scale={1.12} rotate={18} />
      <Headphones x={352} y={196} scale={0.78} rotate={24} />
    </>
  ),
  /** Une réclamation part avec son reçu. */
  claim: (
    <>
      <Envelope x={150} y={142} scale={1.08} rotate={-9} open />
      <Receipt x={300} y={128} scale={0.84} rotate={10} />
    </>
  ),
  /** Rien de rangé pour l'instant. */
  archive: (
    <>
      <Binder x={150} y={118} scale={1.04} rotate={-10} light />
      <Binder x={242} y={112} scale={1.06} rotate={6} />
      <Clock x={350} y={88} scale={0.66} rotate={12} />
    </>
  ),
  /** Un montant à vérifier. */
  receipt: (
    <>
      <Receipt x={186} y={110} scale={0.98} rotate={-6} />
      <Magnifier x={246} y={94} scale={0.94} rotate={-44} />
    </>
  ),
  /** Lecture impossible. Le seul dessin commun à toutes les parties. */
  unplugged: <Unplugged x={206} y={112} scale={1.08} rotate={-4} />,
  /** La séance est finie : le carnet se referme. */
  finished: (
    <>
      <ClosedNotebook x={150} y={140} scale={0.96} rotate={-10} />
      <Plant x={312} y={124} scale={1} />
    </>
  ),
} as const;

export type DeskSceneName = keyof typeof scenes;

/** Scènes qui closent une action : leurs objets se posent sur la table. Les autres sont déjà là. */
const arrivals: ReadonlySet<DeskSceneName> = new Set([
  'transfer',
  'claim',
  'report',
  'leave',
  'finished',
]);

/** Décorative : le titre de la page dit déjà où l'on est. Sur un petit écran, seul le bas est masqué. */
export function DeskScene({ name }: { name: DeskSceneName }) {
  return arrivals.has(name) ? <ArrivingScene key={name} name={name} /> : <Scene name={name} />;
}

/** Un geste calme, sans rebond ni fête : une demande enregistrée n'est pas encore traitée. */
function ArrivingScene({ name }: { name: DeskSceneName }) {
  const progress = useArrival(520);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1] }) },
        ],
      }}
    >
      <Scene name={name} />
    </Animated.View>
  );
}

function Scene({ name }: { name: DeskSceneName }) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 412 280"
      preserveAspectRatio="xMidYMin slice"
      accessible={false}
    >
      {scenes[name]}
    </Svg>
  );
}
