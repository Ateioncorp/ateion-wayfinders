const points = [0, 90, 180, 270];

/** The logo drawing, until the founder's SVG arrives. The needle turns with scrolling (globals.css). */
export function CompassMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      <g fill="none" stroke="var(--art-clay-deep)">
        <circle cx="24" cy="24" r="17" strokeWidth="1.5" />
        <circle cx="24" cy="24" r="13" strokeWidth="0.75" />
      </g>
      {points.map((angle) => (
        <path
          key={angle}
          transform={`rotate(${angle + 45} 24 24)`}
          d="M24 11 L26 22 H22 Z"
          fill="var(--art-gold)"
        />
      ))}
      <g className="compass-needle">
        {points.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 24 24)`}>
            <path
              d="M24 2 L20.5 20.5 L24 24 Z"
              fill={angle ? "var(--art-leaf)" : "var(--art-clay)"}
            />
            <path
              d="M24 2 L27.5 20.5 L24 24 Z"
              fill={angle ? "var(--art-pine)" : "var(--art-clay-deep)"}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
