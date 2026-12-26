import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import type { Pet } from '@/lib/survey';

const INK = '#35261F';
const ROSE = '#DDA999';

const Eyes = () => (
  <>
    <Circle cx={38} cy={44} r={3} fill={INK} />
    <Circle cx={58} cy={44} r={3} fill={INK} />
  </>
);

const Nose = () => (
  <>
    <Path d="M45 51h6l-3 3.5z" fill={INK} />
    <Path
      d="M48 54.5q-3 5-7 2M48 54.5q3 5 7 2"
      fill="none"
      stroke={INK}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </>
);

const Head = ({ color }: { color: string }) => <Ellipse cx={48} cy={46} rx={27} ry={24} fill={color} />;

const ART: Record<Pet, ReactNode> = {
  // An empty pet bed.
  none: (
    <>
      <Ellipse cx={48} cy={58} rx={36} ry={13} fill="#A9BFC9" />
      <Ellipse cx={48} cy={54} rx={26} ry={8} fill="#D5E1E6" />
    </>
  ),
  dog: (
    <>
      <Head color="#CDA67C" />
      <Ellipse cx={48} cy={54} rx={13} ry={10} fill="#FFF8EC" />
      <Nose />
      <Path
        d="M27 26q-16 0-15 18q1 14 9 14q8-2 8-24zM69 26q16 0 15 18q-1 14-9 14q-8-2-8-24z"
        fill="#A97F57"
      />
      <Eyes />
    </>
  ),
  cat: (
    <>
      <Path d="M23 42L25 12L44 25zM73 42L71 12L52 25z" fill="#B9A08C" />
      <Path d="M28 30l1-10l8 6zM68 30l-1-10l-8 6z" fill={ROSE} />
      <Head color="#B9A08C" />
      <Nose />
      <Path
        d="M12 46l13 2M12 55l13-2M84 46l-13 2M84 55l-13-2"
        fill="none"
        stroke="#8E7663"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Eyes />
    </>
  ),
  other: (
    <>
      <Path d="M36 28q-9-24-1-25t9 24zM60 28q9-24 1-25t-9 24z" fill="#D9CFC4" />
      <Path d="M37 22q-4-13-1-14t4 14zM59 22q4-13 1-14t-4 14z" fill={ROSE} />
      <Head color="#D9CFC4" />
      <Nose />
      <Eyes />
    </>
  ),
};

export function PetArt({ pet }: { pet: Pet }) {
  return (
    <Svg width={96} height={74} viewBox="0 0 96 74">
      {ART[pet]}
    </Svg>
  );
}
