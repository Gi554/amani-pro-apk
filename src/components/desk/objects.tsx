import type { ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';
import { deskColors as c } from '../../theme';

/**
 * Objets vus de dessus, à placer dans une scène. La lumière vient du haut à gauche :
 * chaque objet porte une ombre nette, en bas à droite.
 */
export interface DeskObjectProps {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
}

const SHADOW_OFFSET = 'translate(7 9)';
const SHADOW_OPACITY = 0.28;

/** L'onde d'Amani, reprise du fil de la journée. */
const WAVE =
  'M0 0C10 0 12 -16 22 -16S34 14 46 14S60 -18 72 -18S86 8 96 8S108 0 118 0';

function Placed({
  x,
  y,
  scale = 1,
  rotate = 0,
  shadow,
  children,
}: DeskObjectProps & { shadow?: ReactNode; children: ReactNode }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* Le décalage ne tourne pas avec l'objet : la lumière vient toujours du même côté. */}
      {shadow ? (
        <G transform={`${SHADOW_OFFSET} rotate(${rotate})`} opacity={SHADOW_OPACITY}>
          {shadow}
        </G>
      ) : null}
      <G transform={`rotate(${rotate})`}>{children}</G>
    </G>
  );
}

export function Cup(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={56} fill={c.shadow} />}>
      <Circle r={56} fill={c.lavender} />
      <Circle r={48} fill="none" stroke={c.lilac} strokeWidth={3} />
      <Rect x={30} y={-9} width={34} height={18} rx={9} fill={c.white} />
      <Circle r={38} fill={c.white} />
      <Circle r={31} fill={c.tea} />
      <Path
        d="M-20 -12A24 24 0 0 1 -4 -23"
        fill="none"
        stroke={c.teaLight}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <G transform="rotate(62)">
        <Rect x={-4} y={43} width={7} height={36} rx={3.5} fill={c.mango} />
      </G>
    </Placed>
  );
}

const GLASSES_ARMS = 'M-50 -14C-40 -46 -30 -52 -8 -52M50 -14C40 -50 22 -58 4 -58';
const GLASSES_BRIDGE = 'M-9 -4Q0 -12 9 -4';

export function Glasses(props: DeskObjectProps) {
  const frame = (color: string) => (
    <G fill="none">
      <Path d={GLASSES_ARMS} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <Rect x={-56} y={-20} width={48} height={42} rx={19} stroke={color} strokeWidth={7} />
      <Rect x={8} y={-20} width={48} height={42} rx={19} stroke={color} strokeWidth={7} />
      <Path d={GLASSES_BRIDGE} stroke={color} strokeWidth={7} />
    </G>
  );
  return (
    <Placed {...props} shadow={frame(c.shadow)}>
      <G fill={c.white} opacity={0.28}>
        <Rect x={-56} y={-20} width={48} height={42} rx={19} fill={c.white} />
        <Rect x={8} y={-20} width={48} height={42} rx={19} fill={c.white} />
      </G>
      {frame(c.mango)}
      <Path
        d="M-44 4L-32 -9M20 4L32 -9"
        stroke={c.white}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.7}
      />
    </Placed>
  );
}

export function Pen(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-7} y={-64} width={14} height={120} rx={7} fill={c.shadow} />}
    >
      <Rect x={-7} y={-64} width={14} height={104} rx={7} fill={c.violet} />
      <Rect x={-7} y={-20} width={14} height={7} fill={c.mango} />
      <Path d="M-7 36H7L2 58H-2Z" fill={c.lavender} />
      <Path d="M-2 57H2L0 66Z" fill={c.ink} />
      <Rect x={3} y={-58} width={5} height={34} rx={2.5} fill={c.lilac} />
    </Placed>
  );
}

const LEAVES = [0, 1, 2, 3].map((index) => {
  const up = index * 24;
  const reach = 40 - index * 5;
  return {
    left: `M0 ${40 - up}C-12 ${34 - up} -34 ${30 - up} -${reach} ${10 - up}C-20 ${6 - up} -4 ${18 - up} 0 ${40 - up}Z`,
    right: `M0 ${34 - up}C12 ${28 - up} 34 ${24 - up} ${reach} ${4 - up}C20 ${-up} 4 ${12 - up} 0 ${34 - up}Z`,
  };
});

export function Sprig({ onLight = false, ...props }: DeskObjectProps & { onLight?: boolean }) {
  const front = onLight ? c.violet : c.lilac;
  const back = onLight ? c.violetDeep : c.violet;
  return (
    <Placed {...props}>
      {LEAVES.map(({ left, right }) => (
        <G key={left}>
          <Path d={left} fill={back} />
          <Path d={right} fill={front} />
        </G>
      ))}
      <Path d="M0 -36C-12 -50 -8 -66 0 -76C8 -66 12 -50 0 -36Z" fill={front} />
      <Path
        d="M0 72V-50"
        stroke={onLight ? c.white : c.lavender}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    </Placed>
  );
}

/** Carnet ouvert : des notes à gauche, l'onde à droite. */
export function Notebook(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-126} y={-86} width={252} height={172} rx={12} fill={c.shadow} />}
    >
      <Rect x={-126} y={-86} width={252} height={172} rx={12} fill={c.violetDeep} />
      <Path d="M-118 -80H-8Q0 -80 0 -72V80H-112Q-118 80 -118 74Z" fill={c.sheet} />
      <Path d="M118 -80H8Q0 -80 0 -72V80H112Q118 80 118 74Z" fill={c.white} />
      <Path d="M-16 -80H-8Q0 -80 0 -72V80H-16Z" fill={c.lavender} opacity={0.7} />
      <Path
        d="M-104 -48H-34M-104 -22H-52M-104 4H-28M-104 30H-60M-104 56H-44"
        stroke={c.lilac}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <G transform="translate(6 -34) scale(0.86)">
        <Path d={WAVE} fill="none" stroke={c.violet} strokeWidth={8} strokeLinecap="round" />
      </G>
      <Path
        d="M18 10H98M18 32H78M18 54H90"
        stroke={c.lavender}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M0 -60V-48M0 -30V-18M0 0V12M0 30V42M0 58V68"
        stroke={c.mango}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Path d="M60 80V104L67 97L74 104V80Z" fill={c.mango} />
    </Placed>
  );
}

/** Carnet fermé par son élastique : l'espace est verrouillé. */
export function ClosedNotebook(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-70} y={-94} width={140} height={188} rx={14} fill={c.shadow} />}
    >
      <Path d="M18 88V116L26 108L34 116V88Z" fill={c.mango} />
      <Rect x={-64} y={-88} width={134} height={182} rx={12} fill={c.sheet} />
      <Rect x={-70} y={-94} width={134} height={182} rx={14} fill={c.violet} />
      <Path d="M-70 -80Q-70 -94 -56 -94H-46V88H-56Q-70 88 -70 74Z" fill={c.violetDeep} />
      <Rect x={-30} y={-52} width={66} height={56} rx={8} fill={c.white} />
      <G transform="translate(-22 -24) scale(0.43)">
        <Path d={WAVE} fill="none" stroke={c.violet} strokeWidth={12} strokeLinecap="round" />
      </G>
      <Path d="M48 -94V88" stroke={c.mango} strokeWidth={8} />
    </Placed>
  );
}

/** `mail` : un code est arrivé. `call` : un appel avec l'équipe. */
export function Phone({ face = 'mail', ...props }: DeskObjectProps & { face?: 'mail' | 'call' }) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-44} y={-84} width={88} height={168} rx={17} fill={c.shadow} />}
    >
      <Rect x={-44} y={-84} width={88} height={168} rx={17} fill={c.ink} />
      <Rect x={-37} y={-76} width={74} height={152} rx={11} fill={c.violet} />
      {face === 'mail' ? (
        <>
          <Rect x={-28} y={-50} width={56} height={40} rx={6} fill={c.white} />
          <Path
            d="M-26 -47L0 -27L26 -47"
            fill="none"
            stroke={c.lilac}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          {[-25, -15, -5, 5, 15, 25].map((x) => (
            <Circle key={x} cx={x} cy={18} r={3.6} fill={x < 5 ? c.mango : c.lavender} />
          ))}
          <Rect x={-22} y={40} width={44} height={16} rx={8} fill={c.lavender} />
        </>
      ) : (
        <>
          <Circle cy={-20} r={23} fill={c.lavender} />
          <G transform="translate(-29 24) scale(0.5)">
            <Path d={WAVE} fill="none" stroke={c.white} strokeWidth={11} strokeLinecap="round" />
          </G>
          <Circle cx={-14} cy={56} r={9} fill={c.white} />
          <Circle cx={14} cy={56} r={9} fill={c.mango} />
        </>
      )}
    </Placed>
  );
}

/** Loupe : quelqu'un lit le dossier. */
export function Magnifier(props: DeskObjectProps) {
  const shape = (handle: string, rim: string) => (
    <>
      <Rect x={-8} y={44} width={16} height={66} rx={8} fill={handle} />
      <Circle r={44} fill="none" stroke={rim} strokeWidth={10} />
    </>
  );
  return (
    <Placed {...props} shadow={shape(c.shadow, c.shadow)}>
      <Circle r={42} fill={c.white} opacity={0.35} />
      {shape(c.wood, c.mango)}
      <Path
        d="M-26 -8A28 28 0 0 1 -6 -27"
        fill="none"
        stroke={c.white}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </Placed>
  );
}

const KEY = 'M-8 0H56M34 0V18M52 0V22';

export function Key(props: DeskObjectProps) {
  const shape = (color: string) => (
    <G fill="none">
      <Circle cx={-30} r={22} stroke={color} strokeWidth={12} />
      <Path d={KEY} stroke={color} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
  return (
    <Placed {...props} shadow={shape(c.shadow)}>
      {shape(c.mango)}
    </Placed>
  );
}

const SEAL = Array.from({ length: 24 }, (_, index) => {
  const angle = (index * Math.PI) / 12;
  const radius = index % 2 ? 17 : 21;
  const x = (20 + radius * Math.cos(angle)).toFixed(1);
  const y = (42 + radius * Math.sin(angle)).toFixed(1);
  return `${index ? 'L' : 'M'}${x} ${y}`;
}).join('');

/** Feuille écrite. `sealed` en fait un diplôme. */
export function Sheet({ sealed = false, ...props }: DeskObjectProps & { sealed?: boolean }) {
  return (
    <Placed {...props} shadow={<Path d="M-62 -84H62V84H-62Z" fill={c.shadow} />}>
      <Path d="M-62 -84H62V84H-62Z" fill={c.white} />
      <Path d="M-53 -75H53V75H-53Z" fill="none" stroke={c.lavender} strokeWidth={3} />
      <Path d="M-30 -52H30" stroke={c.violetDeep} strokeWidth={8} strokeLinecap="round" />
      <Path
        d="M-38 -26H38M-30 -10H30M-36 6H36"
        stroke={c.lilac}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {sealed ? (
        <>
          <Path d="M12 48L6 78L20 70L34 78L28 48Z" fill={c.violet} />
          <Path d={`${SEAL}Z`} fill={c.mango} />
          <Circle cx={20} cy={42} r={10} fill="none" stroke={c.white} strokeWidth={3} />
        </>
      ) : null}
    </Placed>
  );
}

const weave = (radius: number, count: number): string =>
  Array.from({ length: count }, (_, index) => {
    const start = (index * 2 * Math.PI) / count;
    const end = start + (Math.PI / count) * 0.9;
    const point = (angle: number, reach: number) =>
      `${(Math.cos(angle) * reach).toFixed(1)} ${(Math.sin(angle) * reach).toFixed(1)}`;
    return `M${point(start, radius - 6)}L${point(end, radius + 6)}`;
  }).join('');

const WEAVES = [
  { d: weave(91, 36), color: c.violetDeep },
  { d: weave(63, 24), color: c.violet },
  { d: weave(35, 14), color: c.violetDeep },
];

const BASKET_RINGS = [
  { radius: 104, color: c.woodDark },
  { radius: 98, color: c.mango },
  { radius: 84, color: c.straw },
  { radius: 70, color: c.mango },
  { radius: 56, color: c.straw },
  { radius: 42, color: c.mango },
];

/** Van tressé, pour les référents spirituels. Sans symbole religieux. */
export function Basket(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={104} fill={c.shadow} />}>
      {BASKET_RINGS.map(({ radius, color }) => (
        <Circle key={radius} r={radius} fill={color} />
      ))}
      {WEAVES.map(({ d, color }) => (
        <Path key={d} d={d} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      ))}
    </Placed>
  );
}

export function Calabash(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={48} fill={c.shadow} />}>
      <Circle r={48} fill={c.wood} />
      {Array.from({ length: 16 }, (_, index) => (
        <Path
          key={index}
          d="M0 -44L5 -38L0 -32L-5 -38Z"
          fill={c.straw}
          transform={`rotate(${index * 22.5})`}
        />
      ))}
      <Circle r={31} fill={c.woodDark} />
      <Circle r={27} fill={c.lilac} />
      <Path
        d="M-16 -8A18 18 0 0 1 -2 -18M8 14A16 16 0 0 0 15 6"
        fill="none"
        stroke={c.white}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </Placed>
  );
}

const DAYS = Array.from({ length: 15 }, (_, index) => ({
  x: -48 + (index % 5) * 24,
  y: -14 + Math.floor(index / 5) * 26,
}));

/** Calendrier de bureau, un jour retenu. */
export function Calendar(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-72} y={-74} width={144} height={148} rx={14} fill={c.shadow} />}
    >
      <Rect x={-72} y={-74} width={144} height={148} rx={14} fill={c.white} />
      <Path d="M-72 -38V-60Q-72 -74 -58 -74H58Q72 -74 72 -60V-38Z" fill={c.violet} />
      <Path d="M-34 -84V-62M34 -84V-62" stroke={c.mango} strokeWidth={9} strokeLinecap="round" />
      {DAYS.map(({ x, y }, index) => (
        <Circle
          key={index}
          cx={x}
          cy={y}
          r={index === 7 ? 13 : 6}
          fill={index === 7 ? c.mango : c.lavender}
        />
      ))}
      <Path
        d="M-6 12L-1 17L7 7"
        fill="none"
        stroke={c.ink}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Placed>
  );
}

/** Montre posée : des heures à ouvrir. */
export function Clock(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={66} fill={c.shadow} />}>
      <Circle r={66} fill={c.violet} />
      <Circle r={54} fill={c.white} />
      {Array.from({ length: 12 }, (_, index) => (
        <Path
          key={index}
          d={index % 3 ? 'M0 -46V-42' : 'M0 -46V-36'}
          stroke={index % 3 ? c.lilac : c.violetDeep}
          strokeWidth={5}
          strokeLinecap="round"
          transform={`rotate(${index * 30})`}
        />
      ))}
      <Path d="M0 0L-19 -15" stroke={c.violetDeep} strokeWidth={8} strokeLinecap="round" />
      <Path d="M0 0L22 -26" stroke={c.mango} strokeWidth={6} strokeLinecap="round" />
      <Circle r={6} fill={c.ink} />
    </Placed>
  );
}

export function Envelope({ open = false, ...props }: DeskObjectProps & { open?: boolean }) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-78} y={-52} width={156} height={104} rx={9} fill={c.shadow} />}
    >
      {open ? (
        <>
          <Path d="M-76 -46L-6 -96Q0 -100 6 -96L76 -46Z" fill={c.violetDeep} />
          <Rect x={-60} y={-84} width={120} height={110} rx={6} fill={c.white} />
          <Path
            d="M-42 -62H8M-42 -44H36M-42 -26H22"
            stroke={c.lilac}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </>
      ) : null}
      <Path
        d={
          open
            ? 'M-78 -44L0 12L78 -44V43Q78 52 69 52H-69Q-78 52 -78 43Z'
            : 'M-69 -52H69Q78 -52 78 -43V43Q78 52 69 52H-69Q-78 52 -78 43V-43Q-78 -52 -69 -52Z'
        }
        fill={open ? c.violet : c.lavender}
      />
      <Path
        d={open ? 'M-72 48L-16 4M72 48L16 4' : 'M-72 46L-22 4M72 46L22 4M-72 -46L0 14L72 -46'}
        fill="none"
        stroke={c.lilac}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {open ? null : <Circle cy={10} r={15} fill={c.mango} />}
    </Placed>
  );
}

const BUBBLE =
  'M-62 -44H62Q76 -44 76 -30V24Q76 38 62 38H-30L-54 60V38H-62Q-76 38 -76 24V-30Q-76 -44 -62 -44Z';

/** Papier découpé en bulle : un mot écrit, ou une voix. */
export function Bubble({ voice = false, ...props }: DeskObjectProps & { voice?: boolean }) {
  return (
    <Placed {...props} shadow={<Path d={BUBBLE} fill={c.shadow} />}>
      <Path d={BUBBLE} fill={voice ? c.violet : c.white} />
      {voice ? (
        <G transform="translate(-46 -2) scale(0.78)">
          <Path d={WAVE} fill="none" stroke={c.white} strokeWidth={9} strokeLinecap="round" />
        </G>
      ) : (
        <Path
          d="M-50 -20H46M-50 -2H26M-50 16H36"
          stroke={c.lilac}
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}
    </Placed>
  );
}

/** Fauteuil vu de dessus, dossier en haut, coussin de travers. */
export function Armchair({ light = false, ...props }: DeskObjectProps & { light?: boolean }) {
  const frame = 'M-64 -34Q-64 -60 -38 -60H38Q64 -60 64 -34V38Q64 52 50 52H-50Q-64 52 -64 38Z';
  const arm = light ? c.lilac : c.violet;
  return (
    <Placed {...props} shadow={<Path d={frame} fill={c.shadow} />}>
      <Path d={frame} fill={light ? c.violet : c.violetDeep} />
      <Rect x={-42} y={-32} width={84} height={92} rx={16} fill={light ? c.sheet : c.lavender} />
      <Path d="M-30 46H30" stroke={c.lilac} strokeWidth={4} strokeLinecap="round" />
      <Rect x={-68} y={-30} width={28} height={84} rx={14} fill={arm} />
      <Rect x={40} y={-30} width={28} height={84} rx={14} fill={arm} />
      <Rect x={-54} y={-64} width={108} height={30} rx={15} fill={arm} />
      <G transform="translate(4 -6) rotate(24)">
        <Rect x={-20} y={-20} width={40} height={40} rx={9} fill={c.mango} />
        <Rect x={-12} y={-12} width={24} height={24} rx={5} fill="none" stroke={c.straw} strokeWidth={3} />
      </G>
    </Placed>
  );
}

/** Guéridon entre deux fauteuils. */
export function SideTable(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={40} fill={c.shadow} />}>
      <Circle r={40} fill={c.wood} />
      <Circle r={33} fill={c.tea} />
      <Circle r={17} fill={c.white} />
      <Circle r={12} fill={c.woodDark} />
    </Placed>
  );
}

/** Fanion planté sur un socle : un message mis de côté pour être relu. */
export function Flag(props: DeskObjectProps) {
  const cloth = 'M0 -74C22 -86 38 -62 64 -74V-28C38 -16 22 -40 0 -28Z';
  return (
    <Placed
      {...props}
      shadow={
        <>
          <Rect x={-6} y={-82} width={12} height={138} rx={6} fill={c.shadow} />
          <Path d={cloth} fill={c.shadow} />
          <Circle cy={58} r={24} fill={c.shadow} />
        </>
      }
    >
      <Circle cy={58} r={24} fill={c.violetDeep} />
      <Circle cy={58} r={14} fill={c.violet} />
      <Path d={cloth} fill={c.mango} />
      <Path d="M14 -58C26 -62 36 -50 50 -54" fill="none" stroke={c.straw} strokeWidth={5} strokeLinecap="round" />
      <Rect x={-6} y={-82} width={12} height={138} rx={6} fill={c.lavender} />
    </Placed>
  );
}

/** Sonnette de comptoir, silencieuse. */
export function DeskBell(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={66} fill={c.shadow} />}>
      <Circle r={66} fill={c.violetDeep} />
      <Circle r={55} fill={c.mango} />
      <Circle r={39} fill={c.straw} />
      <Path
        d="M-43 -20A48 48 0 0 1 -19 -43"
        fill="none"
        stroke={c.white}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Circle r={13} fill={c.violetDeep} />
      <Circle cx={-4} cy={-4} r={4} fill={c.lilac} />
    </Placed>
  );
}

/** Pièce sans monnaie ni valeur. */
export function Coin(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Circle r={34} fill={c.shadow} />}>
      <Circle r={34} fill={c.mango} />
      <Circle r={25} fill={c.straw} />
      <G transform="translate(-17 0) scale(0.29)">
        <Path d={WAVE} fill="none" stroke={c.wood} strokeWidth={19} strokeLinecap="round" />
      </G>
    </Placed>
  );
}

const RECEIPT =
  'M-50 -90H50V78L37.5 90L25 78L12.5 90L0 78L-12.5 90L-25 78L-37.5 90L-50 78Z';

export function Receipt(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Path d={RECEIPT} fill={c.shadow} />}>
      <Path d={RECEIPT} fill={c.white} />
      <Path d="M-22 -68H22" stroke={c.violetDeep} strokeWidth={8} strokeLinecap="round" />
      <Path
        d="M-34 -42H2M-34 -20H-6M-34 2H6"
        stroke={c.lilac}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path
        d="M22 -42H34M16 -20H34M24 2H34"
        stroke={c.violet}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path d="M-34 24H34" stroke={c.lavender} strokeWidth={4} strokeLinecap="round" />
      <Rect x={-34} y={38} width={68} height={18} rx={6} fill={c.mango} />
    </Placed>
  );
}

/** Chemise cartonnée, une feuille dépasse. */
export function Folder(props: DeskObjectProps) {
  const back = 'M-96 -62Q-96 -72 -86 -72H-30L-16 -56H86Q96 -56 96 -46V66H-96Z';
  return (
    <Placed {...props} shadow={<Path d={back} fill={c.shadow} />}>
      <Path d={back} fill={c.violetDeep} />
      <Rect x={-76} y={-48} width={150} height={96} rx={5} fill={c.white} />
      <Path
        d="M-58 -30H10M-58 -14H40"
        stroke={c.lilac}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path d="M-96 0Q-96 -4 -92 -4H92Q96 -4 96 0V62Q96 72 86 72H-86Q-96 72 -96 62Z" fill={c.violet} />
      <Rect x={-30} y={20} width={60} height={24} rx={7} fill={c.lavender} />
      <Path d="M96 24H70V44H96Z" fill={c.mango} />
    </Placed>
  );
}

/** Fiche et prise séparées : la connexion est coupée. */
export function Unplugged(props: DeskObjectProps) {
  const cords = 'M-210 46C-150 46 -150 -6 -92 -6M210 -34C156 -34 150 6 96 6';
  return (
    <Placed
      {...props}
      shadow={
        <>
          <Path d={cords} fill="none" stroke={c.shadow} strokeWidth={13} />
          <Rect x={-94} y={-34} width={62} height={56} rx={14} fill={c.shadow} />
          <Rect x={34} y={-28} width={66} height={68} rx={16} fill={c.shadow} />
        </>
      }
    >
      <Path d={cords} fill="none" stroke={c.lilac} strokeWidth={13} strokeLinecap="round" />
      <Path d="M-34 -18H-12M-34 6H-12" stroke={c.sheet} strokeWidth={9} strokeLinecap="round" />
      <Rect x={-94} y={-34} width={62} height={56} rx={14} fill={c.mango} />
      <Rect x={-82} y={-25} width={10} height={38} rx={5} fill={c.straw} />
      <Rect x={34} y={-28} width={66} height={68} rx={16} fill={c.violet} />
      <Path d="M44 -6H56M44 18H56" stroke={c.ink} strokeWidth={9} strokeLinecap="round" />
      <Rect x={76} y={-16} width={10} height={44} rx={5} fill={c.lilac} />
    </Placed>
  );
}

/** Feuilles de longueurs et d'angles inégaux : une plante, jamais une rosace. */
const FRONDS = [
  { angle: 14, size: 0.94 },
  { angle: 150, size: 0.84 },
  { angle: 238, size: 1 },
  { angle: 68, size: 0.8 },
  { angle: 196, size: 0.66 },
  { angle: 292, size: 0.78 },
  { angle: 110, size: 0.96 },
  { angle: 336, size: 0.62 },
];

/** Plante en pot, vue de dessus. */
export function Plant(props: DeskObjectProps) {
  const leaf = 'M0 -2C-30 -14 -34 -50 -4 -80C28 -56 30 -18 0 -2Z';
  return (
    <Placed {...props} shadow={<Circle r={62} fill={c.shadow} />}>
      <Circle r={60} fill={c.tea} />
      <Circle r={50} fill={c.woodDark} />
      {FRONDS.map(({ angle, size }, index) => (
        <G key={angle} transform={`rotate(${angle}) scale(${size})`}>
          <Path d={leaf} fill={index % 3 === 2 ? c.lilac : index % 3 ? c.violetDeep : c.violet} />
          <Path
            d="M0 -10Q2 -36 -3 -62"
            fill="none"
            stroke={index % 3 === 2 ? c.violet : c.lilac}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </G>
      ))}
    </Placed>
  );
}

const SEATS = [
  { angle: 0, color: c.mango },
  { angle: 51, color: c.lilac },
  { angle: 103, color: c.violet },
  { angle: 154, color: c.lavender },
  { angle: 206, color: c.mango },
  { angle: 257, color: c.violet },
  { angle: 309, color: c.lilac },
];

/** Coussins en rond autour d'un tapis. `empty` : il reste une place à prendre. */
export function Gathering({ empty = false, ...props }: DeskObjectProps & { empty?: boolean }) {
  const seats = SEATS.map(({ angle, color }, index) => ({
    angle,
    color,
    open: empty && index === 1,
  }));
  return (
    <Placed
      {...props}
      shadow={seats.map(({ angle, open }) =>
        open ? null : (
          <Rect
            key={angle}
            x={-21}
            y={-93}
            width={42}
            height={38}
            rx={14}
            fill={c.shadow}
            transform={`rotate(${angle})`}
          />
        ),
      )}
    >
      <Circle r={48} fill={c.tea} />
      <Circle r={39} fill="none" stroke={c.straw} strokeWidth={4} strokeDasharray="7 8" />
      <Circle r={27} fill={c.wood} />
      <G transform="translate(-19 0) scale(0.32)">
        <Path d={WAVE} fill="none" stroke={c.straw} strokeWidth={17} strokeLinecap="round" />
      </G>
      {seats.map(({ angle, color, open }) => (
        <G key={angle} transform={`rotate(${angle})`}>
          <Rect
            x={-21}
            y={-93}
            width={42}
            height={38}
            rx={14}
            fill={open ? 'none' : color}
            stroke={open ? c.lilac : undefined}
            strokeWidth={open ? 4 : 0}
            strokeDasharray={open ? '7 7' : undefined}
          />
          {open ? null : (
            <Path
              d="M-9 -74H9"
              stroke={color === c.lavender || color === c.lilac ? c.violet : c.sheet}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.7}
            />
          )}
        </G>
      ))}
    </Placed>
  );
}

/** Plateau de rangement : chaque chose a sa case. */
export function Tray(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-84} y={-62} width={168} height={124} rx={16} fill={c.shadow} />}
    >
      <Rect x={-84} y={-62} width={168} height={124} rx={16} fill={c.wood} />
      <Rect x={-74} y={-52} width={84} height={46} rx={8} fill={c.woodDark} />
      <Rect x={-74} y={4} width={84} height={48} rx={8} fill={c.woodDark} />
      <Rect x={20} y={-52} width={54} height={104} rx={8} fill={c.woodDark} />
      <Circle cx={-50} cy={-29} r={15} fill={c.mango} />
      <Circle cx={-50} cy={-29} r={10} fill={c.straw} />
      <Circle cx={-18} cy={-29} r={15} fill={c.mango} />
      <Circle cx={-18} cy={-29} r={10} fill={c.straw} />
      <Rect x={-64} y={13} width={64} height={30} rx={5} fill={c.lavender} />
      <Path d="M-54 22H-24M-54 33H-12" stroke={c.violet} strokeWidth={4} strokeLinecap="round" />
      <Rect x={30} y={-42} width={11} height={84} rx={5.5} fill={c.violet} />
      <Rect x={30} y={-14} width={11} height={7} fill={c.mango} />
      <Rect x={52} y={-42} width={11} height={84} rx={5.5} fill={c.lilac} />
    </Placed>
  );
}

const HEADBAND = 'M-52 18C-56 -62 56 -62 52 18';

/** Casque audio. */
export function Headphones(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={
        <>
          <Path d={HEADBAND} fill="none" stroke={c.shadow} strokeWidth={16} />
          <Rect x={-68} y={4} width={34} height={58} rx={15} fill={c.shadow} />
          <Rect x={34} y={4} width={34} height={58} rx={15} fill={c.shadow} />
        </>
      }
    >
      <Path d={HEADBAND} fill="none" stroke={c.violet} strokeWidth={16} strokeLinecap="round" />
      <Path d="M-30 -32C-14 -44 14 -44 30 -32" fill="none" stroke={c.lilac} strokeWidth={5} strokeLinecap="round" />
      <Rect x={-68} y={4} width={34} height={58} rx={15} fill={c.lavender} />
      <Rect x={34} y={4} width={34} height={58} rx={15} fill={c.lavender} />
      <Rect x={-46} y={10} width={14} height={46} rx={7} fill={c.mango} />
      <Rect x={32} y={10} width={14} height={46} rx={7} fill={c.mango} />
    </Placed>
  );
}

/** Fiche vidéo. */
export function Clip(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-62} y={-44} width={124} height={88} rx={12} fill={c.shadow} />}
    >
      <Rect x={-62} y={-44} width={124} height={88} rx={12} fill={c.white} />
      <Rect x={-52} y={-34} width={104} height={52} rx={7} fill={c.violet} />
      <Path d="M-9 -22L14 -8L-9 6Z" fill={c.mango} />
      <Path d="M-48 31H48" stroke={c.lavender} strokeWidth={6} strokeLinecap="round" />
      <Path d="M-48 31H-10" stroke={c.violetDeep} strokeWidth={6} strokeLinecap="round" />
    </Placed>
  );
}

/** Carte de visite : l'onde d'Amani tient lieu de portrait. */
export function NameCard(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-76} y={-46} width={152} height={92} rx={12} fill={c.shadow} />}
    >
      <Rect x={-76} y={-46} width={152} height={92} rx={12} fill={c.white} />
      <Rect x={-64} y={-32} width={50} height={50} rx={12} fill={c.lavender} />
      <G transform="translate(-58 -7) scale(0.32)">
        <Path d={WAVE} fill="none" stroke={c.violet} strokeWidth={17} strokeLinecap="round" />
      </G>
      <Path d="M2 -23H54" stroke={c.violetDeep} strokeWidth={8} strokeLinecap="round" />
      <Path d="M2 -4H42M2 12H54" stroke={c.lilac} strokeWidth={5} strokeLinecap="round" />
      <Rect x={-64} y={28} width={128} height={6} rx={3} fill={c.mango} />
    </Placed>
  );
}

const TAG = 'M-34 -40Q-34 -48 -28 -53L-6 -72Q0 -77 6 -72L28 -53Q34 -48 34 -40V56Q34 68 22 68H-22Q-34 68 -34 56Z';

/** Étiquette de prix, sans montant. */
export function Tag(props: DeskObjectProps) {
  return (
    <Placed {...props} shadow={<Path d={TAG} fill={c.shadow} />}>
      <Path
        d="M0 -50C-26 -78 -10 -104 14 -96"
        fill="none"
        stroke={c.lavender}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path d={TAG} fill={c.mango} />
      <Circle cy={-48} r={8} fill={c.violetDeep} />
      <Path d="M-16 -14H16" stroke={c.white} strokeWidth={7} strokeLinecap="round" />
      <G transform="translate(-20 18) scale(0.34)">
        <Path d={WAVE} fill="none" stroke={c.violetDeep} strokeWidth={17} strokeLinecap="round" />
      </G>
      <Path d="M-18 46H18" stroke={c.straw} strokeWidth={6} strokeLinecap="round" />
    </Placed>
  );
}

/** Pense-bête : un coin replié et une punaise. */
export function Memo({ light = false, ...props }: DeskObjectProps & { light?: boolean }) {
  const sheet = 'M-44 -44H44V22L22 44H-44Z';
  return (
    <Placed {...props} shadow={<Path d={sheet} fill={c.shadow} />}>
      <Path d={sheet} fill={light ? c.lavender : c.mango} />
      <Path d="M44 22H22V44Z" fill={light ? c.lilac : c.straw} />
      <Path
        d="M-26 -10H24M-26 8H10"
        stroke={light ? c.violet : c.white}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Circle cy={-32} r={9} fill={light ? c.mango : c.violetDeep} />
      <Circle cx={-3} cy={-35} r={3} fill={c.white} opacity={0.7} />
    </Placed>
  );
}

/** Lecteur vidéo posé sur la table. */
export function Player(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-92} y={-58} width={184} height={116} rx={17} fill={c.shadow} />}
    >
      <Rect x={-92} y={-58} width={184} height={116} rx={17} fill={c.ink} />
      <Rect x={-82} y={-48} width={164} height={96} rx={10} fill={c.violet} />
      <Circle cy={-7} r={26} fill={c.white} />
      <Path d="M-8 -20L15 -7L-8 6Z" fill={c.violetDeep} />
      <Path d="M-64 33H64" stroke={c.lilac} strokeWidth={6} strokeLinecap="round" />
      <Path d="M-64 33H-20" stroke={c.mango} strokeWidth={6} strokeLinecap="round" />
    </Placed>
  );
}

const MIC_BODY = 'M-24 -14H24L13 78Q12 86 4 86H-4Q-12 86 -13 78Z';

export function Microphone(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={
        <>
          <Circle cy={-52} r={40} fill={c.shadow} />
          <Path d={MIC_BODY} fill={c.shadow} />
        </>
      }
    >
      <Path d="M0 84V116" stroke={c.lavender} strokeWidth={9} strokeLinecap="round" />
      <Path d={MIC_BODY} fill={c.violet} />
      <Circle cy={-52} r={40} fill={c.lilac} />
      <Path
        d="M-36 -66H36M-40 -50H40M-35 -34H35M-18 -88V-17M0 -92V-12M18 -88V-17"
        stroke={c.violetDeep}
        strokeWidth={4}
      />
      <Rect x={-30} y={-20} width={60} height={14} rx={7} fill={c.mango} />
      <Rect x={-7} y={14} width={14} height={26} rx={7} fill={c.mango} />
    </Placed>
  );
}

/** Tirage photo : des collines, sans personne. */
export function Photo(props: DeskObjectProps) {
  return (
    <Placed
      {...props}
      shadow={<Rect x={-54} y={-62} width={108} height={124} rx={6} fill={c.shadow} />}
    >
      <Rect x={-54} y={-62} width={108} height={124} rx={6} fill={c.white} />
      <Rect x={-44} y={-52} width={88} height={80} rx={3} fill={c.lilac} />
      <Circle cx={18} cy={-28} r={12} fill={c.mango} />
      <Path d="M-44 8C-26 -22 -8 -14 4 2C16 -12 32 -8 44 6V25Q44 28 41 28H-41Q-44 28 -44 25Z" fill={c.violetDeep} />
    </Placed>
  );
}

/** Classeur à anneaux, dos visible : ce qui est passé reste rangé. */
export function Binder({ light = false, ...props }: DeskObjectProps & { light?: boolean }) {
  const cover = 'M-58 -80Q-58 -88 -50 -88H50Q58 -88 58 -80V80Q58 88 50 88H-50Q-58 88 -58 80Z';
  return (
    <Placed {...props} shadow={<Path d={cover} fill={c.shadow} />}>
      <Path d={cover} fill={light ? c.lilac : c.violet} />
      <Path d="M-58 -80Q-58 -88 -50 -88H-30V88H-50Q-58 88 -58 80Z" fill={light ? c.violet : c.violetDeep} />
      {[-50, 0, 50].map((y) => (
        <Circle key={y} cx={-44} cy={y} r={7} fill={c.straw} />
      ))}
      <Rect x={-12} y={-56} width={56} height={40} rx={6} fill={c.white} />
      <Path d="M-2 -42H34M-2 -30H22" stroke={c.lilac} strokeWidth={5} strokeLinecap="round" />
      <Rect x={-12} y={56} width={56} height={12} rx={6} fill={c.mango} />
    </Placed>
  );
}

/** Carnet de comptes ouvert sur un graphique en barres. */
export function Ledger(props: DeskObjectProps) {
  const page = 'M-74 -54H74V54H-74Z';
  return (
    <Placed {...props} shadow={<Path d={page} fill={c.shadow} />}>
      <Path d={page} fill={c.white} />
      <Path d="M-62 40H62" stroke={c.lavender} strokeWidth={4} strokeLinecap="round" />
      {[
        { x: -50, h: 34, color: c.lilac },
        { x: -26, h: 54, color: c.lilac },
        { x: -2, h: 42, color: c.lilac },
        { x: 22, h: 72, color: c.violet },
        { x: 46, h: 60, color: c.mango },
      ].map(({ x, h, color }) => (
        <Rect key={x} x={x - 8} y={38 - h} width={16} height={h} rx={4} fill={color} />
      ))}
    </Placed>
  );
}

/** Valise fermée, poignée vers le haut : un temps d'absence. */
export function Suitcase(props: DeskObjectProps) {
  const body = 'M-72 -40Q-72 -50 -62 -50H62Q72 -50 72 -40V44Q72 54 62 54H-62Q-72 54 -72 44Z';
  return (
    <Placed {...props} shadow={<Path d={body} fill={c.shadow} />}>
      <Path d="M-24 -50V-66Q-24 -72 -18 -72H18Q24 -72 24 -66V-50" fill="none" stroke={c.woodDark} strokeWidth={8} />
      <Path d={body} fill={c.mango} />
      <Path d="M-40 -50V54M40 -50V54" stroke={c.wood} strokeWidth={9} />
      <Rect x={-14} y={-6} width={28} height={16} rx={4} fill={c.straw} />
      <Path d="M-72 0H72" stroke={c.straw} strokeWidth={3} opacity={0.6} />
    </Placed>
  );
}
