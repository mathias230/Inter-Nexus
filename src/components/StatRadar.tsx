'use client';

interface StatRadarProps {
  metrics: {
    label: string;
    value: number;
    display: string;
  }[];
  size?: number;
}

export function StatRadar({ metrics, size = 240 }: StatRadarProps) {
  const center = size / 2;
  const radius = size * 0.34;
  const count = metrics.length;

  const getPoint = (index: number, factor: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: center + Math.cos(angle) * radius * factor,
      y: center + Math.sin(angle) * radius * factor,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = metrics.map((m, i) =>
    getPoint(i, Math.max(0.08, Math.min(1, m.value / 100)))
  );
  const polygonPath = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="relative flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient
            id="luxuryRadarFill"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#4f8bff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#d4bf92" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {rings.map((ring) => {
          const pts = metrics
            .map((_, i) => getPoint(i, ring))
            .map((p) => `${p.x},${p.y}`)
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="rgba(255, 255, 255, 0.09)"
              strokeWidth="1"
            />
          );
        })}

        {metrics.map((_, i) => {
          const edge = getPoint(i, 1);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={edge.x}
              y2={edge.y}
              stroke="rgba(255, 255, 255, 0.09)"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPath}
          fill="url(#luxuryRadarFill)"
          stroke="#4f8bff"
          strokeWidth="1.5"
        />

        {dataPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="3"
            fill="#f4f4f6"
            stroke="#07080b"
            strokeWidth="1.5"
          />
        ))}

        {metrics.map((m, i) => {
          const labelPt = getPoint(i, 1.24);
          return (
            <g key={m.label}>
              <text
                x={labelPt.x}
                y={labelPt.y - 4}
                textAnchor="middle"
                fill="#8e95a2"
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight="600"
                letterSpacing="0.08em"
              >
                {m.label}
              </text>
              <text
                x={labelPt.x}
                y={labelPt.y + 8}
                textAnchor="middle"
                fill="#f4f4f6"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="700"
              >
                {m.display}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
