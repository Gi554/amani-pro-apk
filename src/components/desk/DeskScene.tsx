import Svg from 'react-native-svg';
import {
  Basket,
  Calabash,
  ClosedNotebook,
  Cup,
  Glasses,
  Key,
  Magnifier,
  Notebook,
  Pen,
  Phone,
  Sheet,
  Sprig,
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
  /** Le carnet fermé, sans tasse : elle est déjà en haut de la journée. */
  calm: (
    <>
      <Sprig x={44} y={170} scale={0.85} rotate={-18} />
      <ClosedNotebook x={190} y={112} scale={0.92} rotate={-8} />
      <Pen x={292} y={118} scale={0.95} rotate={22} />
      <Glasses x={358} y={84} scale={0.72} rotate={14} />
    </>
  ),
} as const;

export type DeskSceneName = keyof typeof scenes;

/** Décorative : le titre de la page dit déjà où l'on est. Sur un petit écran, seul le bas est masqué. */
export function DeskScene({ name }: { name: DeskSceneName }) {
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
