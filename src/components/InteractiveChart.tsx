import React, { useId, useState } from 'react';
import { HistoricalPoint } from '../types';

interface ChartProps {
  data: HistoricalPoint[];
  title?: string;
  primaryLabel: string;
  secondaryLabel?: string;
  unitPrefix?: string;
  unitSuffix?: string;
  formatValue?: (val: number) => string;
  height?: number;
  type?: 'area' | 'bar';
  color?: 'cyan' | 'emerald' | 'amber' | 'indigo' | 'rose';
}

export const InteractiveChart: React.FC<ChartProps> = ({
  data,
  title,
  primaryLabel,
  secondaryLabel,
  unitPrefix = '',
  unitSuffix = '',
  formatValue,
  height = 220,
  type = 'area',
  color = 'cyan',
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const gradientId = useId().replace(/:/g, '');

  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-slate-500">
        No chart data available
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const secondaryValues = data.map((d) => d.secondaryValue ?? 0);
  const hasSecondary = data.some((d) => d.secondaryValue !== undefined);

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const minSec = hasSecondary ? Math.min(...secondaryValues) : 0;
  const maxSec = hasSecondary ? Math.max(...secondaryValues) : 1;

  const span = Math.max(maxValue - minValue, Math.abs(maxValue) * 0.02, 0.2);
  const yMin = minValue - span * 0.2;
  const yMax = maxValue + span * 0.15;
  const yRange = yMax - yMin || 1;

  const paddingLeft = 46;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;
  const width = 560;
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const getX = (index: number) =>
    paddingLeft + (data.length > 1 ? index / (data.length - 1) : 0.5) * chartWidth;
  const getY = (val: number) => paddingTop + chartHeight - ((val - yMin) / yRange) * chartHeight;

  const secSpan = hasSecondary
    ? Math.max(maxSec - minSec, Math.abs(maxSec) * 0.02, 0.2)
    : 1;
  const ySecMin = hasSecondary ? minSec - secSpan * 0.2 : 0;
  const ySecMax = hasSecondary ? maxSec + secSpan * 0.15 : 1;
  const ySecRange = ySecMax - ySecMin || 1;
  const getSecY = (val: number) =>
    paddingTop + chartHeight - ((val - ySecMin) / ySecRange) * chartHeight;

  const linePoints = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
  const areaPoints = `${getX(0)},${paddingTop + chartHeight} ${linePoints} ${getX(
    data.length - 1
  )},${paddingTop + chartHeight}`;

  const secLinePoints = hasSecondary
    ? data.map((d, i) => `${getX(i)},${getSecY(d.secondaryValue || 0)}`).join(' ')
    : '';

  const colorThemes = {
    cyan: {
      stroke: '#0F766E',
      fillStart: 'rgba(15, 118, 110, 0.24)',
      fillEnd: 'rgba(15, 118, 110, 0.01)',
      dot: '#2DB8A6',
    },
    emerald: {
      stroke: '#2DB8A6',
      fillStart: 'rgba(45, 184, 166, 0.24)',
      fillEnd: 'rgba(45, 184, 166, 0.01)',
      dot: '#0F766E',
    },
    amber: {
      stroke: '#F59E2B',
      fillStart: 'rgba(245, 158, 43, 0.24)',
      fillEnd: 'rgba(245, 158, 43, 0.01)',
      dot: '#F59E2B',
    },
    indigo: {
      stroke: '#6366f1',
      fillStart: 'rgba(99, 102, 241, 0.30)',
      fillEnd: 'rgba(99, 102, 241, 0.01)',
      dot: '#818cf8',
    },
    rose: {
      stroke: '#f43f5e',
      fillStart: 'rgba(244, 63, 94, 0.30)',
      fillEnd: 'rgba(244, 63, 94, 0.01)',
      dot: '#fb7185',
    },
  };

  const theme = colorThemes[color];
  const activeIdx = hoverIndex !== null ? hoverIndex : data.length - 1;
  const activePoint = data[activeIdx];

  const format = (v: number) => {
    if (formatValue) return formatValue(v);
    if (v >= 1000000) return `${unitPrefix}${(v / 1000000).toFixed(2)}M${unitSuffix}`;
    if (v >= 1000) return `${unitPrefix}${Math.round(v).toLocaleString()}${unitSuffix}`;
    return `${unitPrefix}${v.toFixed(2)}${unitSuffix}`;
  };

  // Evenly distribute up to 7 X-axis labels so long time ranges never overlap
  const maxLabels = 7;
  const labelIndices = new Set<number>();
  if (data.length <= maxLabels) {
    data.forEach((_, idx) => labelIndices.add(idx));
  } else {
    for (let k = 0; k < maxLabels; k++) {
      labelIndices.add(Math.round((k / (maxLabels - 1)) * (data.length - 1)));
    }
  }

  return (
    <div className="w-full">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-slate-300 tracking-wide uppercase">
            {title}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: theme.stroke }} />
              {primaryLabel}:{' '}
              <strong className="text-slate-100 font-mono tabular-nums">
                {format(activePoint.value)}
              </strong>
            </span>
            {hasSecondary && secondaryLabel && (
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-0.5 rounded-full bg-amber-400" />
                {secondaryLabel}:{' '}
                <strong className="text-slate-100 font-mono tabular-nums">
                  {format(activePoint.secondaryValue || 0)}
                </strong>
              </span>
            )}
            <span className="text-slate-500 font-mono tabular-nums">{activePoint.date}</span>
          </div>
        </div>
      )}

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={`grad-${gradientId}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.fillStart} />
              <stop offset="100%" stopColor={theme.fillEnd} />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => {
            const y = paddingTop + chartHeight * p;
            const gridVal = yMax - p * yRange;
            return (
              <g key={idx}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="rgba(30,41,59,0.10)"
                  strokeDasharray="2 3"
                />
                <text
                  x={paddingLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(71, 85, 105, 0.8)"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`${unitPrefix}${
                    Math.abs(gridVal) >= 1000
                      ? Math.round(gridVal).toLocaleString()
                      : gridVal.toFixed(2)
                  }${unitSuffix}`}
                </text>
              </g>
            );
          })}

          {type === 'bar' ? (
            data.map((d, i) => {
              const barW = Math.min(24, Math.max(8, chartWidth / data.length - 4));
              const x = getX(i) - barW / 2;
              const y = getY(d.value);
              const barH = paddingTop + chartHeight - y;
              const isHovered = hoverIndex === i;
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx={3}
                    fill={isHovered ? theme.dot : theme.stroke}
                    opacity={isHovered ? 1 : 0.75}
                    className="transition-all duration-150 cursor-pointer"
                    onMouseEnter={() => setHoverIndex(i)}
                  />
                  {labelIndices.has(i) && (
                    <text
                      x={getX(i)}
                      y={paddingTop + chartHeight + 16}
                      textAnchor="middle"
                      fill="rgba(71, 85, 105, 0.8)"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {d.date}
                    </text>
                  )}
                </g>
              );
            })
          ) : (
            <>
              <polygon points={areaPoints} fill={`url(#grad-${gradientId})`} />

              <polyline
                fill="none"
                stroke={theme.stroke}
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
              />

              {hasSecondary && (
                <polyline
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={secLinePoints}
                />
              )}

              {data.map((d, i) =>
                labelIndices.has(i) ? (
                  <text
                    key={i}
                    x={getX(i)}
                    y={paddingTop + chartHeight + 16}
                    textAnchor="middle"
                    fill={hoverIndex === i ? '#1E293B' : 'rgba(71, 85, 105, 0.8)'}
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {d.date}
                  </text>
                ) : null
              )}

              {data.map((_, i) => {
                const x = getX(i);
                const colW = Math.max(4, chartWidth / data.length);
                return (
                  <rect
                    key={i}
                    x={x - colW / 2}
                    y={paddingTop}
                    width={colW}
                    height={chartHeight + 20}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIndex(i)}
                  />
                );
              })}

              {hoverIndex !== null && (
                <g>
                  <line
                    x1={getX(hoverIndex)}
                    y1={paddingTop}
                    x2={getX(hoverIndex)}
                    y2={paddingTop + chartHeight}
                    stroke="rgba(30,41,59,0.35)"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={getX(hoverIndex)}
                    cy={getY(data[hoverIndex].value)}
                    r="4.5"
                    fill={theme.dot}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  {hasSecondary && (
                    <circle
                      cx={getX(hoverIndex)}
                      cy={getSecY(data[hoverIndex].secondaryValue || 0)}
                      r="4"
                      fill="#fbbf24"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  )}
                </g>
              )}
            </>
          )}
        </svg>
      </div>
    </div>
  );
};
