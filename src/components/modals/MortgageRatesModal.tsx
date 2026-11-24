import React from 'react';
import { ModalContainer } from './ModalContainer';
import { RATE_MOVEMENT_ANALYSIS } from '../../data/economicData';
import { EconomicIndicator, HistoricalPoint, MarketFeedSources } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { TrendingDown, Calendar, Lock } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  indicators: EconomicIndicator[];
  historicalRates: HistoricalPoint[];
  sources: MarketFeedSources;
}

export const MortgageRatesModal: React.FC<Props> = ({
  isOpen,
  onClose,
  indicators,
  historicalRates,
  sources,
}) => {
  const rate30 = indicators.find((i) => i.id === 'rate-30y');
  const rate15 = indicators.find((i) => i.id === 'rate-15y');
  const t10 = indicators.find((i) => i.id === 'treasury-10y');

  const val30 = rate30?.numericValue ?? 6.84;
  const val15 = rate15?.numericValue ?? 6.12;
  const val10Y = t10?.numericValue ?? 4.31;
  const spreadBps = Math.round((val30 - val10Y) * 100);
  const diff15vs30Bps = Math.round((val30 - val15) * 100);
  const armEstimate = Math.max(4.0, val30 - 0.42);

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Capital Markets Intelligence"
      title="Mortgage Rate Indices & Catalyst Tracker"
      subtitle="Live benchmark view of 30-year, 15-year, and ARM averages, spread dynamics over the 10-Year Treasury, and market drivers."
      maxWidth="max-w-5xl"
    >
      {/* Data Source Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="font-semibold text-cyan-400">Live Data Feed:</span>
          <span>
            10Y Treasury from {sources.treasury.provider} ({sources.treasury.asOf})
          </span>
          <span className="text-slate-600">·</span>
          <span>
            {sources.fred.status === 'live'
              ? `30Y/15Y Mortgage Rates from FRED PMMS (${sources.fred.asOf})`
              : sources.pmms?.status === 'live'
              ? `30Y/15Y Mortgage Rates from Freddie Mac PMMS (${sources.pmms.asOf})`
              : '30Y/15Y Mortgage Rates on Baseline'}
          </span>
        </div>
      </div>

      {/* Benchmark Rate Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">30-Year Fixed Benchmark</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
              {val30.toFixed(2)}%
            </span>
            <span
              className={`text-xs font-semibold font-mono ${
                rate30?.isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {rate30?.change ?? '-0.06%'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {rate30?.isLive ? `${rate30.source} · ${rate30.asOf}` : 'Conforming prime baseline'}
          </span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">15-Year Fixed Benchmark</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white tabular-nums">
              {val15.toFixed(2)}%
            </span>
            <span
              className={`text-xs font-semibold font-mono ${
                rate15?.isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {rate15?.change ?? '-0.04%'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {diff15vs30Bps} bps lower than 30Y
          </span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">5/1 ARM Hybrid Est.</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white tabular-nums">
              {armEstimate.toFixed(2)}%
            </span>
            <span className="text-xs font-semibold text-slate-400 font-mono">
              -42 bps vs 30Y
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Initial 5-year fixed period</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Spread to 10Y Treasury</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
              {spreadBps} bps
            </span>
            <span className="text-xs text-slate-400 font-mono">({val10Y.toFixed(2)}% 10Y)</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Historical norm: 170–190 bps</span>
        </div>
      </div>

      {/* Historical Chart: 30Y Fixed vs 10Y Treasury */}
      <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl">
        <InteractiveChart
          data={historicalRates}
          title="12-Month 30-Year Fixed Mortgage Rate vs. 10-Year US Treasury Yield"
          primaryLabel={
            sources.fred.status === 'live'
              ? '30Y Fixed (FRED PMMS)'
              : sources.pmms?.status === 'live'
              ? '30Y Fixed (Freddie Mac PMMS)'
              : '30Y Implied'
          }
          secondaryLabel="10Y Treasury (Treasury.gov)"
          unitSuffix="%"
          color="cyan"
          height={230}
        />
        <div className="mt-2 text-xs text-slate-400 leading-relaxed">
          The gap between the cyan line (30Y Mortgage) and gold dashed line (10Y Treasury) illustrates the mortgage risk spread ({spreadBps} bps today). When bond volatility eases, mortgage rates can compress even if the 10Y Treasury stays flat.
        </div>
      </div>

      {/* Why Rates Moved Today & What Could Move Them Next */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Why Rates Moved Today
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {RATE_MOVEMENT_ANALYSIS.todaySummary} Current spread stands at {spreadBps} bps over the {val10Y.toFixed(2)}% 10-Year Treasury benchmark.
          </p>
          <div className="space-y-2 pt-2 border-t border-slate-800">
            {RATE_MOVEMENT_ANALYSIS.whatMovedRatesToday.map((item, idx) => (
              <div key={idx} className="p-2.5 bg-slate-900/80 rounded-lg text-xs space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span className="text-white">{item.factor}</span>
                  <span className="text-emerald-400 font-mono text-[11px]">{item.direction}</span>
                </div>
                <p className="text-slate-400 text-[11px]">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              What Could Move Them Next
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Upcoming macroeconomic calendar releases that have highest statistical correlation with mortgage bond repricing.
          </p>
          <div className="space-y-2 pt-2 border-t border-slate-800">
            {RATE_MOVEMENT_ANALYSIS.whatCouldMoveThemNext.map((item, idx) => (
              <div key={idx} className="p-2.5 bg-slate-900/80 rounded-lg text-xs space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span className="text-white">{item.event}</span>
                  <span className="text-amber-400 font-mono text-[11px]">{item.impact}</span>
                </div>
                <div className="text-[11px] text-cyan-400 font-mono">{item.date}</div>
                <p className="text-slate-400 text-[11px]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lock vs Float Strategy Box */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
        <Lock className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-slate-300">
          <strong className="text-white block mb-0.5">Loan Officer Lock/Float Recommendation:</strong>
          If closing within 21 days, <strong>LOCK</strong> to eliminate downside risk ahead of upcoming CPI and FOMC sessions. If closing in 45+ days, consider floating with a defensive stop-lock threshold above {(val30 + 0.15).toFixed(2)}%.
        </div>
      </div>
    </ModalContainer>
  );
};
