/** Nested line arches, the "m" of the logo opening from the bottom edge. Sits on black. */
const ARCHES = [
  { radius: 14, opacity: 1 },
  { radius: 30, opacity: 0.8 },
  { radius: 46, opacity: 0.6 },
  { radius: 62, opacity: 0.42 },
  { radius: 78, opacity: 0.28 },
];

export function CardArches({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 358 226"
      preserveAspectRatio="xMaxYMax slice"
      fill="none"
      className={className}
    >
      {ARCHES.map(({ radius: r, opacity }) => (
        <path
          key={r}
          d={`M${260 - r} 226V150a${r} ${r} 0 0 1 ${2 * r} 0V226`}
          stroke="var(--mm-accent)"
          strokeWidth={1.5}
          opacity={opacity}
        />
      ))}
    </svg>
  );
}
