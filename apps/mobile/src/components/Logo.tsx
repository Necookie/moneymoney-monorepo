import Svg, { Circle } from 'react-native-svg';
import { dotLogo } from '@/lib/dotLogo';
import { colors } from '@/lib/theme';

const CELL = 10;
const DOT_RADIUS = 4.2;

/**
 * Dot-matrix "mm." wordmark, or the "m." mark for square places. Keep it at 15px or taller:
 * smaller than that the dots run together.
 */
export function Logo({
  kind = 'word',
  height = 20,
  color = colors.ink,
  periodColor = color,
}: {
  kind?: 'word' | 'mark';
  height?: number;
  color?: string;
  periodColor?: string;
}) {
  const { columns, rows, letters, period } = dotLogo(kind);
  const centre = (n: number) => n * CELL + CELL / 2;
  return (
    <Svg
      accessibilityRole="image"
      accessibilityLabel="Money Money"
      width={(height * columns) / rows}
      height={height}
      viewBox={`0 0 ${columns * CELL} ${rows * CELL}`}
    >
      {letters.map(([x, y]) => (
        <Circle key={`${x}:${y}`} cx={centre(x)} cy={centre(y)} r={DOT_RADIUS} fill={color} />
      ))}
      <Circle cx={centre(period[0])} cy={centre(period[1])} r={DOT_RADIUS} fill={periodColor} />
    </Svg>
  );
}
