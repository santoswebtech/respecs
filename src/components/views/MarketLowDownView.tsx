import React from 'react';
import { LiveMarketState } from '../../hooks/useLiveMarketData';
import { FED_MEETINGS, RATE_MOVEMENT_ANALYSIS } from '../../data/economicData';
import { MarketLowDownTab } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { Calendar, Info, Layers, Lock, Percent, TrendingDown } from 'lucide-react';

interface Props {
  activeTab: MarketLowDownTab;
  onChangeTab: (tab: MarketLowDownTab) => void;
  market: LiveMarketState;
}

const TABS: Array<{ id: MarketLowDownTab; label: string }> = [
  { id: 'capital_markets', label: 'Capital Markets' },
  { id: 'bonds', label: 'Bonds' },
  { id: 'monetary', label: 'Monetary' },
  { id: 'fed_calendar', label: 'Fed Calendar' },
];

export const MarketLowDownView: React.FC<Props> = ({
  activeTab,
  onChangeTab,
  market,
}) => {
  const rate30 = market.indicators.find((i) => i.id === 'rate-30y');
  const rate15 = market.indicators.find((i) => i.id === 'rate-15y');
  const fedFunds = market.indicators.find((i) => i.id === 'fed-funds');
  const coreCpi = market.indicators.find((i) => i.id === 'inflation-cpi');
  const unemployment = market.indicators.find((i) => i.id === 'unemployment');

  const spreadBps = Math.round(
    (market.current30YearRate - market.current10YearTreasury) * 100
  );
  const diff15vs30Bps = Math.round(
    (market.current30YearRate - market.current15YearRate) * 100
  );
  const armEstimate = Math.max(4.0, market.current30YearRate - 0.42);
  const curveSlopeBps = Math.round(
    (market.current10YearTreasury - market.current2YearTreasury) * 100
  );
  const isInverted = market.current2YearTreasury > market.current10YearTreasury;

  return (
    <div className="space-y-6">
      {/* View Header & Submenu Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs font-semibold text-cyan-400">Market Low Down</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Capital Markets, Bonds & Federal Reserve Watch
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-cyan-400 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Submenu 1: Capital Markets */}
      {activeTab === 'capital_markets' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">30-Year Fixed Benchmark</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
                  {market.current30YearRate.toFixed(2)}%
                </span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    rate30?.isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {rate30?.change ?? '+0.17%'}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {rate30?.source} · {rate30?.asOf}
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">15-Year Fixed Benchmark</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white tabular-nums">
                  {market.current15YearRate.toFixed(2)}%
                </span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    rate15?.isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {rate15?.change ?? '+0.21%'}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {diff15vs30Bps} bps below 30Y
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">5/1 Hybrid ARM Estimate</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white tabular-nums">
                  {armEstimate.toFixed(2)}%
                </span>
                <span className="text-xs font-mono text-slate-400">-42 bps vs 30Y</span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Anchored off 5Y Treasury ({market.current5YearTreasury.toFixed(2)}%)
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Spread to 10Y Treasury</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                  {spreadBps} bps
                </span>
                <span className="text-xs font-mono text-slate-400">
                  ({market.current10YearTreasury.toFixed(2)}% 10Y)
                </span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Historical norm: 170–190 bps
              </span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
            <InteractiveChart
              data={market.historicalRates}
              title="12-Month 30-Year Fixed Mortgage Rate vs. 10-Year US Treasury Yield"
              primaryLabel={
                market.sources.pmms?.status === 'live' ? '30Y Fixed (Freddie Mac)' : '30Y Implied'
              }
              secondaryLabel="10Y Treasury (Treasury.gov)"
              unitSuffix="%"
              color="cyan"
              height={250}
            />
            <p className="text-xs text-slate-400 leading-relaxed">
              The spread between the cyan 30-Year Fixed line and dashed gold 10-Year Treasury line ({spreadBps} bps today) captures mortgage servicing volatility and prepayment risk.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white">Why Rates Moved Recently</h2>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {RATE_MOVEMENT_ANALYSIS.todaySummary}
              </p>
              <div className="space-y-2 pt-2 border-t border-slate-800">
                {RATE_MOVEMENT_ANALYSIS.whatMovedRatesToday.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-950/70 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-white">{item.factor}</span>
                      <span className="text-emerald-400 font-mono">{item.direction}</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold text-white">Upcoming Catalysts & Lock Strategy</h2>
              </div>
              <div className="space-y-2">
                {RATE_MOVEMENT_ANALYSIS.whatCouldMoveThemNext.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-950/70 rounded-xl text-xs space-y-0.5">
                    <div className="flex justify-between font-semibold">
                      <span className="text-white">{item.event}</span>
                      <span className="text-amber-400 font-mono text-[11px]">{item.impact}</span>
                    </div>
                    <div className="text-[11px] text-cyan-400 font-mono">{item.date}</div>
                    <p className="text-slate-400 text-[11px]">{item.detail}</p>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed">
                <strong className="text-white block mb-0.5">Lock / Float Guidance:</strong>
                Within 21 days of closing, locking protects against CPI/FOMC spikes. Longer horizons can float with a defensive lock trigger above {(market.current30YearRate + 0.15).toFixed(2)}%.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 2: Bonds */}
      {activeTab === 'bonds' && (
        <div className="space-y-6">
          <div className="p-5 bg-slate-900/80 border border-cyan-500/30 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
              <Info className="w-4 h-4" />
              <span>How MBS & Treasury Bonds Control Mortgage Rates</span>
            </div>
            <p className="text-sm text-white leading-relaxed">
              Mortgage rates do not move one-for-one with the Federal Reserve overnight rate—they track <strong>10-Year U.S. Treasury yields</strong> and <strong>agency Mortgage-Backed Securities (MBS)</strong> trading.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300">
                MBS Bond Price UP (Yields Down) → Mortgage Rates Go DOWN
              </div>
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300">
                MBS Bond Price DOWN (Yields Up) → Mortgage Rates Go UP
              </div>
            </div>
          </div>

          {/* 2Y / 5Y / 10Y / 30Y Live Treasury Par Curve + MBB ETF */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-slate-400 block">10-Year US Treasury</span>
                  <span className="text-3xl font-bold font-mono text-cyan-400 tabular-nums">
                    {market.current10YearTreasury.toFixed(2)}%
                  </span>
                </div>
                <span className="text-xs font-mono text-slate-300">
                  {market.yieldCurve.y10.change >= 0 ? '+' : ''}
                  {Math.round(market.yieldCurve.y10.change * 100)} bps
                </span>
              </div>
              <p className="text-xs text-slate-400">
                U.S. Treasury Par Yield ({market.yieldCurve.asOf}). Primary sovereign benchmark for 30-year fixed mortgages.
              </p>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-slate-400 block">30-Year US Treasury</span>
                  <span className="text-3xl font-bold font-mono text-white tabular-nums">
                    {market.current30YearTreasury.toFixed(2)}%
                  </span>
                </div>
                <span className="text-xs font-mono text-slate-300">
                  {market.yieldCurve.y30.change >= 0 ? '+' : ''}
                  {Math.round(market.yieldCurve.y30.change * 100)} bps
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Long-duration fiscal & inflation expectations anchor across 30-year sovereign debt.
              </p>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-slate-400 block">iShares MBS ETF (MBB)</span>
                  <span className="text-3xl font-bold font-mono text-white tabular-nums">
                    ${(market.mbsEtf?.price ?? market.currentMbsPrice).toFixed(2)}
                  </span>
                </div>
                <span
                  className={`text-xs font-mono font-semibold ${
                    (market.mbsEtf?.change ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {market.mbsEtf
                    ? `${market.mbsEtf.change >= 0 ? '+' : ''}${market.mbsEtf.changePercent.toFixed(2)}%`
                    : 'Proxy'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {market.mbsEtf
                  ? `${market.mbsEtf.source} · Day range $${market.mbsEtf.dayLow?.toFixed(2) ?? '—'}–$${market.mbsEtf.dayHigh?.toFixed(2) ?? '—'}`
                  : 'Agency Mortgage-Backed Security bond price proxy.'}
              </p>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                U.S. Treasury Par Yield Curve ({market.yieldCurve.asOf})
              </h2>
              <span className="text-xs font-mono text-cyan-400">
                10Y–2Y Slope: {curveSlopeBps >= 0 ? `+${curveSlopeBps}` : curveSlopeBps} bps (
                {isInverted ? 'Inverted' : 'Positive Slope'})
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
                <span className="text-slate-500 text-[11px] block">2-YEAR</span>
                <span className="text-xl font-bold text-white">
                  {market.current2YearTreasury.toFixed(2)}%
                </span>
                <span className="text-[11px] text-slate-400 block">Fed Policy Anchor</span>
              </div>
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
                <span className="text-slate-500 text-[11px] block">5-YEAR</span>
                <span className="text-xl font-bold text-white">
                  {market.current5YearTreasury.toFixed(2)}%
                </span>
                <span className="text-[11px] text-slate-400 block">Hybrid ARM Pricing</span>
              </div>
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
                <span className="text-slate-500 text-[11px] block">10-YEAR</span>
                <span className="text-xl font-bold text-cyan-400">
                  {market.current10YearTreasury.toFixed(2)}%
                </span>
                <span className="text-[11px] text-slate-400 block">30Y Mortgage Bellwether</span>
              </div>
              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl">
                <span className="text-slate-500 text-[11px] block">30-YEAR</span>
                <span className="text-xl font-bold text-white">
                  {market.current30YearTreasury.toFixed(2)}%
                </span>
                <span className="text-[11px] text-slate-400 block">Long-Duration Benchmark</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 3: Monetary */}
      {activeTab === 'monetary' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Fed Funds Target</span>
              <span className="text-2xl font-bold font-mono text-white tabular-nums">
                {fedFunds?.value ?? '4.75% – 5.00%'}
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                {fedFunds?.isLive ? `FRED Live (${fedFunds.asOf})` : 'FOMC Overnight Target'}
              </span>
            </div>
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Core CPI Inflation (YoY)</span>
              <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                {coreCpi?.value ?? '3.3%'}
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                {coreCpi?.isLive ? `FRED BLS (${coreCpi.asOf})` : 'Fed Target: 2.0%'}
              </span>
            </div>
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">National Unemployment</span>
              <span className="text-2xl font-bold font-mono text-white tabular-nums">
                {unemployment?.value ?? `${market.currentUnemployment.toFixed(1)}%`}
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                {unemployment?.isLive ? `FRED BLS (${unemployment.asOf})` : 'BLS Reference'}
              </span>
            </div>
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Real GDP Growth (SAAR)</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                {market.currentGdpGrowth.toFixed(1)}%
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Quarterly Real Output
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {market.indicators
              .filter((i) => i.category === 'Macro')
              .map((ind) => (
                <div
                  key={ind.id}
                  className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{ind.name}</h3>
                    <span className="font-mono font-bold text-cyan-400 tabular-nums">
                      {ind.value}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{ind.description}</p>
                  <div className="p-3 bg-slate-950/70 rounded-xl text-xs text-slate-300">
                    <strong className="text-cyan-300 block mb-0.5">Housing & Rate Link:</strong>
                    {ind.whyItMatters}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Submenu 4: Fed Calendar */}
      {activeTab === 'fed_calendar' && (
        <div className="space-y-6">
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-cyan-400 block mb-1">
                Current Monetary Policy Stance
              </span>
              <div className="text-2xl font-bold font-mono text-white">
                Fed Funds Target: {fedFunds?.value ?? '4.75% – 5.00%'}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                FOMC adjusts overnight policy across 8 scheduled meetings per year based on Core inflation and labor data.
              </p>
            </div>
            <div className="flex items-center gap-6 text-xs font-mono tabular-nums">
              <div>
                <span className="text-slate-500 block">Core CPI</span>
                <span className="text-white font-bold">{coreCpi?.value ?? '3.3%'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Unemployment</span>
                <span className="text-white font-bold">{unemployment?.value ?? '4.1%'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Real GDP</span>
                <span className="text-emerald-400 font-bold">{market.currentGdpGrowth.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FED_MEETINGS.map((meeting, idx) => (
              <div
                key={idx}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span className="text-sm font-bold text-white font-mono">{meeting.date}</span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-cyan-300">
                    {meeting.decisionExpected}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-mono">
                    <span className="text-slate-400">25 bps Cut Probability</span>
                    <span className="text-emerald-400 font-bold">
                      {meeting.probabilities.cut25bps}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${meeting.probabilities.cut25bps}%` }}
                    />
                    <div
                      className="h-full bg-slate-600"
                      style={{ width: `${meeting.probabilities.pause}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono mt-1">
                    <span>Cut 25 bps ({meeting.probabilities.cut25bps}%)</span>
                    <span>Pause / Hold ({meeting.probabilities.pause}%)</span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                  <strong className="text-slate-200">Focus: </strong>
                  {meeting.keyFocus}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
