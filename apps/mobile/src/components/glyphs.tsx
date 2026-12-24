import type { ComponentType } from 'react';
import Svg, { Path } from 'react-native-svg';

export interface GlyphProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Line icons the icon set doesn't have, drawn on the same 24-unit grid and stroke. */
function glyph(d: string, weight = 1): ComponentType<GlyphProps> {
  return function Glyph({ size = 24, color = '#000000', strokeWidth = 1.75 }) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d={d}
          stroke={color}
          strokeWidth={strokeWidth * weight}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  };
}

export const Food = glyph('M4 11h16a8 8 0 0 1-16 0zM9 7V4M14 7V4');
export const Bus = glyph('M5 6h14v11H5zM5 12h14M8 17v2M16 17v2');
export const Bank = glyph('M4 10l8-6 8 6zM6 10v8M10 10v8M14 10v8M18 10v8M4 20h16');
export const Smartphone = glyph('M7 3h10v18H7zM11 18h2');
export const Cash = glyph(
  'M3 7h18v11H3zM12 10.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4M6 12.5h.01M18 12.5h.01',
);
export const Briefcase = glyph('M4 8h16v11H4zM9 8V5h6v3M4 13h16');
export const Plane = glyph('M21 3L3 10.5l6.5 3L12.5 20zM9.5 13.5L21 3');
export const Ellipsis = glyph('M6 12h.01M12 12h.01M18 12h.01', 1.6);
export const Backspace = glyph('M9 6h11v12H9l-5-6zM12.5 10l4 4M16.5 10l-4 4');
export const Contactless = glyph(
  'M7 9a6 6 0 0 1 0 6M11 6.5a11 11 0 0 1 0 11M15 4a16 16 0 0 1 0 16',
);
export const WifiOff = glyph(
  'M4 4l16 16M12 19h.01M8.5 15.5a5 5 0 0 1 5-1.2M5 12a10 10 0 0 1 4.2-2.6M13 8.9A10 10 0 0 1 19 12M2 8.5a15 15 0 0 1 4-2.5M10.5 5A15 15 0 0 1 22 8.5',
);
