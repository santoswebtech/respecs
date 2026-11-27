import React, { useMemo, useState } from 'react';
import {
  HistoricalPoint,
  HomeHeroMetricId,
  HousingInventoryTab,
  LocationData,
  MarketLowDownTab,
  TimeRangeOption,
  TimeSeriesPoint,
} from '../../types';
import { LiveMarketState } from '../../hooks/useLiveMarketData';
import { RATE_MOVEMENT_ANALYSIS } from '../../data/economicData';
import { InteractiveChart } from '../InteractiveChart';
import { SubmarketHeatMap } from '../SubmarketHeatMap';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Home,
  Layers,
  MapPin,
  Percent,
  TrendingUp,
} from 'lucide-react';

interface Props {
  market: LiveMarketState;
  locations: LocationData[];
  currentLocation: LocationData;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  onNavigateMarketLowDown: (tab: MarketLowDownTab) => void;
  onNavigateHousingInventory: (tab: HousingInventoryTab) => void;
}

const TIME_RANGES: TimeRangeOption[] = ['1M', '3M', '6M', '1Y', '3Y', '5Y'];

function filterSeriesByRange(
  points: TimeSeriesPoint[],
  range: TimeRangeOption
): HistoricalPoint[] {
  if (!points || points.length === 0) return [];
  const lastDate = new Date(points[points.length - 1].isoDate);
  const cutoff = new Date(lastDate);

  if (range === '1M') cutoff.setMonth(cutoff.getMonth() - 1);
  else if (range === '3M') cutoff.setMonth(cutoff.getMonth() - 3);
  else if (range === '6M') cutoff.setMonth(cutoff.getMonth() - 6);
  else if (range === '1Y') cutoff.setFullYear(cutoff.getFullYear() - 1);
  else if (range === '3Y') cutoff.setFullYear(cutoff.getFullYear() - 3);
  else cutoff.setFullYear(cutoff.getFullYear() - 5);

  const cutoffIso = cutoff.toISOString().slice(0, 10);
  const sliced = points.filter((p) => p.isoDate >= cutoffIso);
  const source = sliced.length >= 2 ? sliced : points.slice(-Math.min(points.length, 12));

  // Downsample long daily series to <= 90 points for crisp SVG rendering
  const step = source.length > 90 ? Math.ceil(source.length / 90) : 1;
  const sampled = source.filter((_, idx) => idx % step === 0 || idx === source.length - 1);

  return sampled.map((pt) => {
    const [y, m, d] = pt.isoDate.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mon = months[Number(m) - 1] || m;
    const label =
      range === '1M' || range === '3M'
        ? `${mon} ${Number(d)}`
        : `${mon} '${y.slice(2)}`;
    return {
      date: label,
      value: pt.value,
      secondaryValue: pt.secondaryValue,
    };
  });
}

export const HomeSummaryView: React.FC<Props> = ({
  market,
  locations,
  currentLocation,
  selectedLocationId,
  onSelectLocation,
  onNavigateMarketLowDown,
  onNavigateHousingInventory,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<HomeHeroMetricId>('current_rate');
  const [isTrendExpanded, setIsTrendExpanded] = useState<boolean>(true);
  const [timeRange, setTimeRange] = useState<TimeRangeOption>('1Y');

  const rate30Ind = market.indicators.find((i) => i.id === 'rate-30y');
  const unempInd = market.indicators.find((i) => i.id === 'unemployment');
  const spreadBps = Math.round(
    (market.current30YearRate - market.current10YearTreasury) * 100
  );
  const rentValue = currentLocation.medianGrossRent ?? currentLocation.averageRent;
  const rentLabel =
    currentLocation.medianGrossRent !== undefined ? 'MEDIAN GROSS RENT' : 'REFERENCE RENT';

  const handleHeroCardClick = (metricId: HomeHeroMetricId) => {
    if (selectedMetric === metricId) {
      setIsTrendExpanded((prev) => !prev);
    } else {
      setSelectedMetric(metricId);
      setIsTrendExpanded(true);
    }
  };

  // Build chart & impact context for the selected hero card
  const activeTrendConfig = useMemo(() => {
    switch (selectedMetric) {
      case 'current_rate': {
        const raw =
          market.historicalSeries.mortgage30y.length > 0
            ? market.historicalSeries.mortgage30y
            : market.historicalRates.map((h, idx) => ({
                isoDate: `2026-${String(idx + 1).padStart(2, '0')}-01`,
                value: h.value,
                secondaryValue: h.secondaryValue,
              }));
        return {
          title: '30-Year vs 15-Year Fixed Mortgage Rate History',
          primaryLabel: '30Y Fixed',
          secondaryLabel: '15Y Fixed',
          unitPrefix: '',
          unitSuffix: '%',
          color: 'cyan' as const,
          data: filterSeriesByRange(raw, timeRange),
          impactHeadline: `Current 30Y Fixed at ${market.current30YearRate.toFixed(2)}% (${spreadBps} bps spread over 10Y Treasury)`,
          impactSummary:
            RATE_MOVEMENT_ANALYSIS.todaySummary + ' ' + RATE_MOVEMENT_ANALYSIS.bondSpreadStatus,
          bullets: [
            `30-Year Freddie Mac PMMS stands at ${market.current30YearRate.toFixed(2)}% vs ${market.current15YearRate.toFixed(2)}% for 15-Year fixed loans.`,
            `Primary mortgage spread over the 10-Year Treasury (${market.current10YearTreasury.toFixed(2)}%) is ${spreadBps} bps (historical normal: 170–190 bps).`,
            `Every 0.25% rate move shifts monthly P&I by ~$65/mo on a $400,000 loan.`,
          ],
          targetTab: 'capital_markets' as MarketLowDownTab,
          targetLabel: 'Open Capital Markets Deep Dive',
        };
      }
      case 'mbs_bond': {
        return {
          title: 'iShares MBS ETF (MBB) Agency Bond Price Trend',
          primaryLabel: 'MBB Price',
          secondaryLabel: undefined,
          unitPrefix: '$',
          unitSuffix: '',
          color: 'indigo' as const,
          data: filterSeriesByRange(market.historicalSeries.mbsEtf, timeRange),
          impactHeadline: market.mbsEtf
            ? `MBB trading at $${market.mbsEtf.price.toFixed(2)} (${market.mbsEtf.change >= 0 ? '+' : ''}${market.mbsEtf.changePercent.toFixed(2)}% today)`
            : 'Agency MBS Bond Pricing Proxy',
          impactSummary:
            'Mortgage lenders price daily rate sheets off agency Mortgage-Backed Security (MBS) bond prices rather than the overnight Fed Funds rate. Rising MBS prices mean lower yields and downward pressure on mortgage rates.',
          bullets: [
            'Inverse Rule: When MBB / UMBS bond prices rally, lender rate-sheet pricing improves.',
            'When bond investors sell MBS on hot inflation or supply fears, lenders raise borrower rates or fees.',
            market.fedMbsHoldingsBillions
              ? `Federal Reserve holds $${(market.fedMbsHoldingsBillions.value / 1000).toFixed(2)}T in agency MBS on its H.4.1 balance sheet.`
              : 'Track MBB alongside 10Y Treasury yields for intraday rate-lock timing.',
          ],
          targetTab: 'bonds' as MarketLowDownTab,
          targetLabel: 'Explore Yield Curve & Bonds',
        };
      }
      case 'sp500': {
        return {
          title: 'S&P 500 Index (^GSPC) Trend vs Bond Allocation',
          primaryLabel: 'S&P 500',
          secondaryLabel: undefined,
          unitPrefix: '',
          unitSuffix: '',
          color: 'emerald' as const,
          data: filterSeriesByRange(market.historicalSeries.sp500, timeRange),
          impactHeadline: market.sp500
            ? `S&P 500 at ${market.sp500.price.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${market.sp500.changePercent >= 0 ? '+' : ''}${market.sp500.changePercent.toFixed(2)}% today)`
            : 'S&P 500 Equity Risk Gauge',
          impactSummary:
            'Equity markets compete with fixed-income bonds for global capital. Sharp S&P 500 pullbacks typically spark a "flight to safety" into Treasuries and MBS—pushing yields and mortgage rates down.',
          bullets: [
            'Risk-On Equity Rallies: Capital rotates out of bonds into stocks, sometimes nudging Treasury yields upward.',
            'Risk-Off Equity Sell-Offs: Investors bid up safe-haven Treasuries & MBS, compressing mortgage rates.',
            'Strong corporate earnings also support household wealth and luxury/move-up housing demand.',
          ],
          targetTab: 'capital_markets' as MarketLowDownTab,
          targetLabel: 'View Capital Markets Drivers',
        };
      }
      case 'treasury_yields': {
        return {
          title: '10-Year vs 30-Year U.S. Treasury Par Yield History',
          primaryLabel: '10Y Treasury',
          secondaryLabel: '30Y Treasury',
          unitPrefix: '',
          unitSuffix: '%',
          color: 'amber' as const,
          data: filterSeriesByRange(market.historicalSeries.treasury, timeRange),
          impactHeadline: `10Y Treasury at ${market.current10YearTreasury.toFixed(2)}% · 30Y Treasury at ${market.current30YearTreasury.toFixed(2)}%`,
          impactSummary:
            'The 10-Year Treasury is the global risk-free anchor for 30-year fixed mortgages because average mortgage lifespans run 7–10 years due to refinances and moves. The 30-Year Treasury reflects long-run fiscal & inflation expectations.',
          bullets: [
            `2Y–10Y Slope: ${Math.round((market.current10YearTreasury - market.current2YearTreasury) * 100)} bps (2Y at ${market.current2YearTreasury.toFixed(2)}%).`,
            `10Y–30Y Term Spread: ${Math.round((market.current30YearTreasury - market.current10YearTreasury) * 100)} bps.`,
            `Published daily by the U.S. Department of the Treasury (latest trading day: ${market.yieldCurve.asOf}).`,
          ],
          targetTab: 'bonds' as MarketLowDownTab,
          targetLabel: 'Open Full Yield Curve View',
        };
      }
      case 'unemployment_gdp': {
        return {
          title: 'U.S. Unemployment Rate & Real GDP Growth Trend',
          primaryLabel: 'Unemployment',
          secondaryLabel: 'Real GDP Growth',
          unitPrefix: '',
          unitSuffix: '%',
          color: 'rose' as const,
          data: filterSeriesByRange(market.historicalSeries.macro, timeRange),
          impactHeadline: `Unemployment at ${market.currentUnemployment.toFixed(1)}% · Real GDP Growth at ${market.currentGdpGrowth.toFixed(1)}%`,
          impactSummary:
            'Employment and GDP growth drive the Federal Reserve’s dual mandate alongside inflation. Cooling labor or slowing GDP increases FOMC rate-cut expectations, pushing bond yields and mortgage rates lower.',
          bullets: [
            'Rising Unemployment / Soft Payrolls: Typically bond-bullish and lowers mortgage rates as recession hedges build.',
            'Hot GDP / Tight Labor Market: Keeps inflation sticky and delays Fed rate cuts, keeping yields elevated.',
            'Housing demand relies directly on stable household employment in local metro job markets.',
          ],
          targetTab: 'monetary' as MarketLowDownTab,
          targetLabel: 'Open Monetary & Fed Calendar',
        };
      }
    }
  }, [selectedMetric, timeRange, market, spreadBps]);

  const periodStats = useMemo(() => {
    const pts = activeTrendConfig.data;
    if (!pts || pts.length === 0) return null;
    const vals = pts.map((p) => p.value);
    const first = vals[0];
    const last = vals[vals.length - 1];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const delta = last - first;
    return { first, last, min, max, delta };
  }, [activeTrendConfig]);

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-cyan-400 tracking-wide">
            Home · Market Summary
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Mortgage, Bond & Macro Snapshot
          </h1>
        </div>
        <p className="text-xs text-slate-400">
          Select any of the 5 market cards below to expand its multi-year trend and rate impact.
        </p>
      </div>

      {/* Row 1: 5 Hero Metric Cards Matching Wireframe */}
      <section
        aria-label="Core Market Benchmarks"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
      >
        {/* Card 1: Current Rate */}
        <button
          type="button"
          onClick={() => handleHeroCardClick('current_rate')}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            selectedMetric === 'current_rate' && isTrendExpanded
              ? 'bg-slate-900 border-cyan-400/70 ring-1 ring-cyan-400/20'
              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">Current Rate</span>
            <Percent className="w-4 h-4 text-cyan-400 shrink-0" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              {market.current30YearRate.toFixed(2)}%
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
              30Y Fixed · 15Y {market.current15YearRate.toFixed(2)}%
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className={rate30Ind?.isPositive ? 'text-emerald-400' : 'text-rose-400'}>
              {rate30Ind?.change ?? '+0.17%'} wk
            </span>
            <span className="text-slate-500">{rate30Ind?.asOf ?? 'PMMS'}</span>
          </div>
        </button>

        {/* Card 2: MBS Bond */}
        <button
          type="button"
          onClick={() => handleHeroCardClick('mbs_bond')}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            selectedMetric === 'mbs_bond' && isTrendExpanded
              ? 'bg-slate-900 border-cyan-400/70 ring-1 ring-cyan-400/20'
              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">MBS Bond</span>
            <Layers className="w-4 h-4 text-indigo-400 shrink-0" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              ${(market.mbsEtf?.price ?? market.currentMbsPrice).toFixed(2)}
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
              iShares MBS ETF (MBB)
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span
              className={
                (market.mbsEtf?.change ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }
            >
              {market.mbsEtf
                ? `${market.mbsEtf.change >= 0 ? '+' : ''}${market.mbsEtf.changePercent.toFixed(2)}%`
                : 'Intraday'}
            </span>
            <span className="text-slate-500">{market.mbsEtf?.asOf ?? 'Live'}</span>
          </div>
        </button>

        {/* Card 3: S&P Stock Market */}
        <button
          type="button"
          onClick={() => handleHeroCardClick('sp500')}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            selectedMetric === 'sp500' && isTrendExpanded
              ? 'bg-slate-900 border-cyan-400/70 ring-1 ring-cyan-400/20'
              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">S&P Stock Market</span>
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              {market.sp500
                ? market.sp500.price.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : '—'}
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
              S&P 500 Index (^GSPC)
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span
              className={
                (market.sp500?.change ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }
            >
              {market.sp500
                ? `${market.sp500.changePercent >= 0 ? '+' : ''}${market.sp500.changePercent.toFixed(2)}%`
                : 'Syncing'}
            </span>
            <span className="text-slate-500">{market.sp500?.asOf ?? 'Live'}</span>
          </div>
        </button>

        {/* Card 4: 10 & 30 Year Treasury */}
        <button
          type="button"
          onClick={() => handleHeroCardClick('treasury_yields')}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            selectedMetric === 'treasury_yields' && isTrendExpanded
              ? 'bg-slate-900 border-cyan-400/70 ring-1 ring-cyan-400/20'
              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">10 & 30 Year Treasury</span>
            <Activity className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              {market.current10YearTreasury.toFixed(2)}%
              <span className="text-sm font-normal text-slate-400"> / {market.current30YearTreasury.toFixed(2)}%</span>
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
              10Y Yield · 30Y Yield
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span
              className={market.yieldCurve.y10.change <= 0 ? 'text-emerald-400' : 'text-rose-400'}
            >
              10Y {market.yieldCurve.y10.change >= 0 ? '+' : ''}
              {market.yieldCurve.y10.change.toFixed(2)}%
            </span>
            <span className="text-slate-500">{market.yieldCurve.asOf}</span>
          </div>
        </button>

        {/* Card 5: Unemployment & GDP */}
        <button
          type="button"
          onClick={() => handleHeroCardClick('unemployment_gdp')}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            selectedMetric === 'unemployment_gdp' && isTrendExpanded
              ? 'bg-slate-900 border-cyan-400/70 ring-1 ring-cyan-400/20'
              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">Unemployment & GDP</span>
            <DollarSign className="w-4 h-4 text-rose-400 shrink-0" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              {market.currentUnemployment.toFixed(1)}%
              <span className="text-sm font-normal text-slate-400"> / {market.currentGdpGrowth.toFixed(1)}%</span>
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
              Jobless Rate · Real GDP
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-slate-300">
              {unempInd?.isLive ? `FRED ${unempInd.asOf}` : 'Macro Baseline'}
            </span>
            <span className="text-slate-500">BLS / BEA</span>
          </div>
        </button>
      </section>

      {/* Row 2: Expandable Historical Trend & "What Happened & Impact to Rates" Panel */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-cyan-400 block">
              What Happened & Impact on Mortgage Rates
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {activeTrendConfig.impactHeadline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe Switcher */}
            <div
              role="group"
              aria-label="Historical Chart Timeframe"
              className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg"
            >
              {TIME_RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTimeRange(r)}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    timeRange === r
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsTrendExpanded((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{isTrendExpanded ? 'Collapse' : 'Expand Trend'}</span>
              {isTrendExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {isTrendExpanded && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Interactive Multi-Timeframe Chart */}
            <div className="lg:col-span-7 space-y-4">
              <InteractiveChart
                data={activeTrendConfig.data}
                title={`${activeTrendConfig.title} (${timeRange})`}
                primaryLabel={activeTrendConfig.primaryLabel}
                secondaryLabel={activeTrendConfig.secondaryLabel}
                unitPrefix={activeTrendConfig.unitPrefix}
                unitSuffix={activeTrendConfig.unitSuffix}
                color={activeTrendConfig.color}
                height={250}
              />

              {periodStats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80 text-xs font-mono tabular-nums">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Period Start</span>
                    <span className="font-semibold text-slate-200">
                      {activeTrendConfig.unitPrefix}
                      {periodStats.first.toFixed(2)}
                      {activeTrendConfig.unitSuffix}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Period Low</span>
                    <span className="font-semibold text-slate-200">
                      {activeTrendConfig.unitPrefix}
                      {periodStats.min.toFixed(2)}
                      {activeTrendConfig.unitSuffix}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Period High</span>
                    <span className="font-semibold text-slate-200">
                      {activeTrendConfig.unitPrefix}
                      {periodStats.max.toFixed(2)}
                      {activeTrendConfig.unitSuffix}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Net Change ({timeRange})</span>
                    <span
                      className={`font-semibold ${
                        periodStats.delta >= 0 ? 'text-cyan-400' : 'text-amber-400'
                      }`}
                    >
                      {periodStats.delta >= 0 ? '+' : ''}
                      {activeTrendConfig.unitPrefix}
                      {periodStats.delta.toFixed(2)}
                      {activeTrendConfig.unitSuffix}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right 5 Cols: Rate Impact Narrative & Drivers */}
            <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-slate-800 lg:pl-6">
              <div>
                <h3 className="text-sm font-bold text-white mb-1.5">
                  What Happened & Rate Impact
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {activeTrendConfig.impactSummary}
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 border-t border-slate-800/80 pt-3">
                {activeTrendConfig.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-cyan-400 font-mono mt-0.5">•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateMarketLowDown(activeTrendConfig.targetTab)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  <span>{activeTrendConfig.targetLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Row 3: Location-Based Market Intelligence Below */}
      <section aria-label="Location-Based Market Intelligence" className="space-y-5">
        <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold">
                <MapPin className="w-3.5 h-3.5" />
                <span>Location-Based Market Intelligence</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-400">{currentLocation.region}</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300 font-mono">{currentLocation.marketType}</span>
                {currentLocation.demographicsAsOf && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-emerald-400 font-mono">
                      {currentLocation.demographicsProvider ?? 'Census ACS'} (
                      {currentLocation.demographicsAsOf})
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {currentLocation.name}, {currentLocation.state}
              </h2>
              <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
                {currentLocation.tagline}
              </p>
              {market.sources.census.status !== 'live' && (
                <p className="text-xs text-amber-300">
                  Census rent and income estimates unavailable (
                  {market.sources.census.message ?? 'showing reference values'}); displaying
                  reference data.
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 shrink-0">
              <label htmlFor="home-location-select" className="text-xs text-slate-400 whitespace-nowrap">
                Switch Metro Market:
              </label>
              <div className="relative">
                <select
                  id="home-location-select"
                  value={selectedLocationId}
                  onChange={(e) => onSelectLocation(e.target.value)}
                  className="appearance-none bg-slate-950 border border-slate-700 hover:border-cyan-500 rounded-xl px-4 py-2 pr-9 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer transition-colors"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id} className="bg-slate-900 text-white">
                      {loc.name}, {loc.state} ({loc.region})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 6 Local Telemetry Figures */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-4 border-t border-slate-800/80 text-xs font-mono tabular-nums">
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('value')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">MEDIAN PRICE</span>
              <span className="font-bold text-white text-sm">
                ${currentLocation.medianListingPrice.toLocaleString()}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('value')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">$/SQFT</span>
              <span className="font-bold text-cyan-300 text-sm">
                ${currentLocation.pricePerSqFt}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('supply')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">ACTIVE HOMES</span>
              <span className="font-bold text-white text-sm">
                {currentLocation.activeInventory.toLocaleString()}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('supply')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">SUPPLY</span>
              <span className="font-bold text-amber-300 text-sm">
                {currentLocation.monthsOfSupply} mo
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('velocity')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">MEDIAN DOM</span>
              <span className="font-bold text-white text-sm">
                {currentLocation.medianDaysOnMarket}d
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('local_market')}
              className="text-left p-3 bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 rounded-xl transition-colors cursor-pointer"
            >
              <span className="text-slate-500 block text-[10px]">{rentLabel}</span>
              <span className="font-bold text-emerald-400 text-sm">
                ${rentValue.toLocaleString()}/mo
              </span>
              {currentLocation.medianGrossRentYoY !== undefined && (
                <span className="text-[10px] text-slate-400 block">
                  {currentLocation.medianGrossRentYoY > 0 ? '+' : ''}
                  {currentLocation.medianGrossRentYoY}% YoY
                </span>
              )}
            </button>
          </div>

          {/* 3 Quick Local Pillar Jump Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigateHousingInventory('supply')}
              className="text-left p-4 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-cyan-500/40 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div>
                <span className="text-xs text-slate-400 block">Local Supply & Absorption</span>
                <span className="text-lg font-bold font-mono text-white tabular-nums">
                  {currentLocation.activeInventory.toLocaleString()} listings
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  {currentLocation.activeInventoryYoY > 0 ? '+' : ''}
                  {currentLocation.activeInventoryYoY}% YoY · {currentLocation.monthsOfSupply} mo supply
                </span>
              </div>
              <Home className="w-4 h-4 text-cyan-400 shrink-0 mt-1" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateHousingInventory('value')}
              className="text-left p-4 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-cyan-500/40 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div>
                <span className="text-xs text-slate-400 block">Local Value & Pricing</span>
                <span className="text-lg font-bold font-mono text-white tabular-nums">
                  ${currentLocation.medianListingPrice.toLocaleString()}
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  ${currentLocation.pricePerSqFt}/sqft · {currentLocation.listToSaleRatio}% list-to-sale
                </span>
              </div>
              <DollarSign className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateHousingInventory('velocity')}
              className="text-left p-4 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-cyan-500/40 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div>
                <span className="text-xs text-slate-400 block">Local Velocity & Cuts</span>
                <span className="text-lg font-bold font-mono text-white tabular-nums">
                  {currentLocation.medianDaysOnMarket} Days on Market
                </span>
                <span className="text-xs text-slate-400 block mt-0.5">
                  {currentLocation.priceCutPercent}% of listings with price reductions
                </span>
              </div>
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
            </button>
          </div>
        </div>

        {/* Submarket Spatial Heat Map */}
        <SubmarketHeatMap
          key={`heatmap-home-${currentLocation.id}`}
          location={currentLocation}
          onSelectSubmarket={() => onNavigateHousingInventory('local_market')}
        />
      </section>
    </div>
  );
};
