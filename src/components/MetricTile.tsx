import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface MetricTileProps {
  title: string;
  category: string;
  value: string | number;
  subValue?: string;
  badgeText?: string;
  badgeTrend?: 'up' | 'down' | 'neutral';
  badgeIntent?: 'positive' | 'negative' | 'warning' | 'neutral';
  caption: string;
  sparklineData?: number[];
  sparklineColor?: string;
  icon: React.ReactNode;
  onClick: () => void;
  highlight?: boolean;
}

export const MetricTile: React.FC<MetricTileProps> = ({
  title,
  category,
  value,
  subValue,
  badgeText,
  badgeIntent = 'neutral',
  caption,
  sparklineData,
  sparklineColor = '#06b6d4',
  icon,
  onClick,
  highlight = false,
}) => {
  const intentColors = {
    positive: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    negative: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    warning: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    neutral: 'text-slate-400 bg-slate-800/80 border-slate-700/60',
  };

  return (
    <button
      onClick={onClick}
      className={`group w-full text-left p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden ${
        highlight
          ? 'bg-gradient-to-b from-cyan-950/20 via-slate-900 to-slate-950 border-cyan-500/40 hover:border-cyan-400 shadow-md'
          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900 shadow-sm'
      }`}
    >
      <div>
        {/* Top Kicker and Icon */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            {category}
          </span>
          <div className="text-slate-400 group-hover:text-cyan-400 transition-colors p-1.5 rounded-lg bg-slate-800/40">
            {icon}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-white group-hover:text-cyan-200 transition-colors line-clamp-1">
          {title}
        </h3>

        {/* Primary Value */}
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums tracking-tight">
            {value}
          </span>
          {subValue && (
            <span className="text-xs text-slate-400 font-mono">
              {subValue}
            </span>
          )}
        </div>

        {/* Badges / Change Indicator */}
        {badgeText && (
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded border ${intentColors[badgeIntent]}`}
            >
              {badgeText}
            </span>
          </div>
        )}
      </div>

      {/* Caption & Click Affordance */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-400 line-clamp-1 text-[11px]">{caption}</span>
        <span className="text-cyan-400 opacity-80 group-hover:opacity-100 flex items-center gap-0.5 shrink-0 pl-2 font-medium group-hover:translate-x-0.5 transition-transform text-[11px]">
          <span>Explore</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </button>
  );
};
