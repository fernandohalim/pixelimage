const RAMP = ["#155e75", "#0e7490", "#0891b2", "#22d3ee", "#67e8f9"]; // cyan-800 → cyan-300

export function MosaicLogo({ className }: { className?: string }) {
  const N = 5;
  const pad = 16;
  const inner = 100 - pad * 2;
  const cell = inner / N;
  const gap = cell * 0.08;

  const cells = [];
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const t = (gx + gy) / (2 * (N - 1)); // diagonal gradient
      cells.push(
        <rect
          key={`${gx}-${gy}`}
          x={pad + gx * cell + gap / 2}
          y={pad + gy * cell + gap / 2}
          width={cell - gap}
          height={cell - gap}
          fill={RAMP[Math.round(t * (RAMP.length - 1))]}
        />,
      );
    }
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <rect width="100" height="100" fill="#0a0f12" />
      {cells}
    </svg>
  );
}
