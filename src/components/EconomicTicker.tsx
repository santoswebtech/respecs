import React, { useState } from 'react';
import {
  EconomicIndicator,
  MarketFeedSources,
  MarketLowDownTab,
} from '../types';
import { ArrowUpRight, HelpCircle, RefreshCw } from 'lucide-react';

interface Props {
  indicators: EconomicIndicator[];
  sources: MarketFeedSources;
  lastUpdated: Date;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefreshNow: () => void;
  onSelectMarketTab: (tab: MarketLowDownTab) => void;
  onOpenDefinitions: () => void;
}

export const EconomicTicker: React.FC<Props> = ({
  indicators,
  sources,
  lastUpdated,
  isLoading,
  isRefreshing,
  onRefreshNow,
  onSelectMarketTab,
  onOpenDefinitions,
}) => {
  const [hoveredIndicator, setHoveredIndicator] = useState<EconomicIndicator | null>(null);

  const handleClick = (ind: EconomicIndicator) => {
    if (ind.category === 'Rates') onSelectMarketTab('capital_markets');
    else if (ind.category === 'Bonds') onSelectMarketTab('bonds');
    else if (ind.id === 'fed-funds') onSelectMarketTab('fed_calendar');
    else onSelectMarketTab('monetary');
  };

  const formattedTime = lastUpdated.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const treasuryLive = sources.treasury.status === 'live';
  const pmmsLive = sources.pmms?.status === 'live';
  const mbsLive = sources.mbs?.status === 'live';
  const sp500Live = sources.sp500?.status === 'live';
  const fredLive = sources.fred.status === 'live';

  const anyLive = treasuryLive || pmmsLive || mbsLive || sp500Live || fredLive;
  const feedLabel = isLoading
    ? 'Syncing...'
    : fredLive
    ? 'Live Market Feeds'
    : anyLive
    ? 'Live Market Ticker'
    : 'Baseline Feed';

  return (
    <div className="relative w-full bg-slate-900/95 border-b border-slate-800/90 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-2 gap-4">
          {/* Live Feed Status & Refresh Control */}
          <div className="flex items-center gap-2 shrink-0 pr-3 border-r border-slate-800">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                anyLive ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-semibold text-white whitespace-nowrap">
              {feedLabel}
            </span>
            <span className="text-[10px] text-slate-400 font-mono hidden md:inline whitespace-nowrap tabular-nums">
              {formattedTime}
            </span>
            <button
              type="button"
              onClick={onRefreshNow}
              disabled={isRefreshing}
              title="Refresh Treasury, Freddie Mac PMMS, MBB, and S&P 500 feeds"
              className="p-1 text-slate-400 hover:text-cyan-400 rounded hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              aria-label="Refresh live market data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
          </div>

          {/* Scrollable Market Indicator Strip */}
          <div className="flex-1 flex items-center gap-4 overflow-x-auto no-scrollbar">
            {indicators.map((ind) => (
              <div
                key={ind.id}
                className="relative shrink-0"
                onMouseEnter={() => setHoveredIndicator(ind)}
                onMouseLeave={() => setHoveredIndicator(null)}
              >
                <button
                  type="button"
                  onClick={() => handleClick(ind)}
                  className="flex items-center gap-1.5 text-xs py-1 px-2 rounded hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="text-slate-400 font-medium">{ind.shortName}:</span>
                  <span className="font-mono font-bold text-white tabular-nums">{ind.value}</span>
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums ${
                      ind.isPositive ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {ind.change}
                  </span>
                </button>

                {hoveredIndicator?.id === ind.id && (
                  <div className="hidden lg:block fixed mt-2 z-50 w-72 p-3.5 bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl text-xs space-y-2 pointer-events-none">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 gap-2">
                      <span className="font-bold text-white">{ind.name}</span>
                      <span className="text-[10px] text-cyan-400 font-mono shrink-0">
                        {ind.frequency}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed text-[11px]">{ind.description}</p>
                    <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                      <span className="truncate">
                        {ind.isLive
                          ? `Live · ${ind.source}${ind.asOf ? ` (${ind.asOf})` : ''}`
                          : ind.source || 'Baseline Reference'}
                      </span>
                      <ArrowUpRight className="w-3 h-3 text-emerald-400 shrink-0 ml-1" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Definitions link */}
          <button
            type="button"
            onClick={onOpenDefinitions}
            className="hidden sm:flex shrink-0 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 items-center gap-1 pl-3 border-l border-slate-800 whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" />
            <span>Definitions</span>
          </button>
        </div>
      </div>
    </div>
  );
};
