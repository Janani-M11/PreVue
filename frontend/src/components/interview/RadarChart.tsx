interface RadarChartProps {
    data: {
        label: string;
        value: number; // 0-100
    }[];
    size?: number;
}

const RadarChart = ({ data, size = 300 }: RadarChartProps) => {
    const center = size / 2;
    const radius = size * 0.38;
    const levels = 5;
    const angleStep = (2 * Math.PI) / data.length;

    // Generate polygon points for a given radius scale
    const getPolygonPoints = (scale: number): string => {
        return data
            .map((_, i) => {
                const angle = i * angleStep - Math.PI / 2;
                const x = center + radius * scale * Math.cos(angle);
                const y = center + radius * scale * Math.sin(angle);
                return `${x},${y}`;
            })
            .join(' ');
    };

    // Generate data polygon points
    const getDataPoints = (): string => {
        return data
            .map((d, i) => {
                const angle = i * angleStep - Math.PI / 2;
                const scale = d.value / 100;
                const x = center + radius * scale * Math.cos(angle);
                const y = center + radius * scale * Math.sin(angle);
                return `${x},${y}`;
            })
            .join(' ');
    };

    // Get label positions
    const getLabelPosition = (index: number) => {
        const angle = index * angleStep - Math.PI / 2;
        const labelRadius = radius + 30;
        return {
            x: center + labelRadius * Math.cos(angle),
            y: center + labelRadius * Math.sin(angle),
        };
    };

    return (
        <div className="flex justify-center">
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Background grid */}
                {Array.from({ length: levels }, (_, i) => (
                    <polygon
                        key={`grid-${i}`}
                        points={getPolygonPoints((i + 1) / levels)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-border"
                        opacity={0.3}
                    />
                ))}

                {/* Axis lines */}
                {data.map((_, i) => {
                    const angle = i * angleStep - Math.PI / 2;
                    const x = center + radius * Math.cos(angle);
                    const y = center + radius * Math.sin(angle);
                    return (
                        <line
                            key={`axis-${i}`}
                            x1={center}
                            y1={center}
                            x2={x}
                            y2={y}
                            stroke="currentColor"
                            strokeWidth="0.5"
                            className="text-border"
                            opacity={0.3}
                        />
                    );
                })}

                {/* Data polygon */}
                <polygon
                    points={getDataPoints()}
                    fill="rgba(99, 102, 241, 0.15)"
                    stroke="rgb(99, 102, 241)"
                    strokeWidth="2"
                    className="transition-all duration-500"
                />

                {/* Data points */}
                {data.map((d, i) => {
                    const angle = i * angleStep - Math.PI / 2;
                    const scale = d.value / 100;
                    const x = center + radius * scale * Math.cos(angle);
                    const y = center + radius * scale * Math.sin(angle);
                    return (
                        <circle
                            key={`point-${i}`}
                            cx={x}
                            cy={y}
                            r="4"
                            fill="rgb(99, 102, 241)"
                            stroke="white"
                            strokeWidth="2"
                            className="transition-all duration-500"
                        />
                    );
                })}

                {/* Labels */}
                {data.map((d, i) => {
                    const pos = getLabelPosition(i);
                    return (
                        <text
                            key={`label-${i}`}
                            x={pos.x}
                            y={pos.y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-foreground text-[11px] font-medium"
                        >
                            <tspan x={pos.x} dy="-0.3em">{d.label}</tspan>
                            <tspan x={pos.x} dy="1.2em" className="fill-muted-foreground text-[10px]">
                                {d.value}%
                            </tspan>
                        </text>
                    );
                })}
            </svg>
        </div>
    );
};

export default RadarChart;
