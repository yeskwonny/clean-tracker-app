import Svg, { Path } from 'react-native-svg';

type IconProps = { color: string; size?: number };

function LineIcon({ d, color, size = 20 }: IconProps & { d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export const BackIcon = (p: IconProps) => <LineIcon d="M12.5 4L6.5 10l6 6" {...p} />;
export const MinusIcon = (p: IconProps) => <LineIcon d="M4 10h12" {...p} />;
export const PlusIcon = (p: IconProps) => <LineIcon d="M4 10h12M10 4v12" {...p} />;
export const CheckIcon = (p: IconProps) => <LineIcon d="M4 10.6l4 4L16.2 6" {...p} />;
