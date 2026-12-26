import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

// Curved fluff around the body, exported from the design canvas (screen D2).
const STRANDS =
  'M83.0 53.0Q90.0 53.0 90.9 57.0M82.4 59.1Q89.3 60.3 95.8 58.3M80.8 64.9Q87.3 67.4 91.2 68.3M78.1 70.4Q84.0 74.1 86.4 79.8M74.4 75.2Q79.6 79.9 83.5 76.2M69.9 79.3Q74.1 84.9 78.8 89.7M64.7 82.5Q67.8 88.8 76.1 91.0M59.0 84.7Q60.9 91.5 59.3 95.6M53.0 85.9Q53.7 92.8 48.7 94.8M47.0 85.9Q46.3 92.8 51.8 100.2M41.0 84.7Q39.1 91.5 38.6 91.5M35.3 82.5Q32.2 88.8 30.2 96.2M30.1 79.3Q25.9 84.9 25.6 86.8M25.6 75.2Q20.4 79.9 22.5 82.3M21.9 70.4Q16.0 74.1 13.0 75.9M19.2 64.9Q12.7 67.4 12.2 71.0M17.6 59.1Q10.7 60.3 9.1 61.1M17.0 53.0Q10.0 53.0 8.1 58.7M17.6 46.9Q10.7 45.7 4.2 43.7M19.2 41.1Q12.7 38.6 6.6 40.5M21.9 35.6Q16.0 31.9 12.0 23.8M25.6 30.8Q20.4 26.1 18.5 26.8M30.1 26.7Q25.9 21.1 24.6 14.9M35.3 23.5Q32.2 17.2 27.9 11.0M41.0 21.3Q39.1 14.5 39.4 7.6M47.0 20.1Q46.3 13.2 47.1 10.7M53.0 20.1Q53.7 13.2 58.9 6.8M59.0 21.3Q60.9 14.5 63.1 11.0M64.7 23.5Q67.8 17.2 65.3 15.7M69.9 26.7Q74.1 21.1 77.1 15.3M74.4 30.8Q79.6 26.1 81.0 25.5M78.1 35.6Q84.0 31.9 89.9 30.9M80.8 41.1Q87.3 38.6 89.8 36.8M82.4 46.9Q89.3 45.7 93.8 48.3';

const BODY = '#ABA29B';
const FACE = '#3B2C22';
const CHEEK = '#D99A86';

// Decorative: the text next to it carries the meaning, so screen readers skip it.
export function DustBunny({ size = 40 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Ellipse cx={50} cy={95} rx={36} ry={5} fill="#46332A" opacity={0.13} />
      <Path d={STRANDS} fill="none" stroke={BODY} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={50} cy={53} r={37} fill={BODY} />
      <Ellipse cx={31} cy={63} rx={5} ry={3} fill={CHEEK} />
      <Ellipse cx={69} cy={63} rx={5} ry={3} fill={CHEEK} />
      <Circle cx={39} cy={53} r={4.5} fill={FACE} />
      <Circle cx={61} cy={53} r={4.5} fill={FACE} />
      <Path d="M46 62Q50 66 54 62" fill="none" stroke={FACE} strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}
