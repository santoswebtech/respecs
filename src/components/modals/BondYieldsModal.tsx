import React from 'react';
import { ModalContainer } from './ModalContainer';
import { EconomicIndicator, MarketFeedSources, MbbQuote, YieldCurveSnapshot } from '../../types';
import { Info } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  yieldCurve: YieldCurveSnapshot;
  indicators: EconomicIndicator[];
  sources: MarketFeedSources;
  mbsEtf?: MbbQuote;
  fedMbsHoldingsBillions?: {
    value: number;
    change: number;
    asOf: string;
    source: string;
  };
}

function formatBpsDelta(delta: number): string {
  const bps = Math.round(delta * 100);
  const sign = bps > 0 ? '+' : '';
  return `${sign}${bps} bps`;
}

export const BondYieldsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  yieldCurve,
  indicators,
  sources,
  mbsEtf,
  fedMbsHoldingsBillions,
}) => {
  const mbs = indicators.find((i) => i.id === 'mbs-umbs');
  const isInverted = yieldCurve.y2.value > yieldCurve.y10.value;
  const curveSlopeBps = Math.round((yieldCurve.y10.value - yieldCurve.y2.value) * 100);

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Fixed Income & Bond Mechanics"
      title="U.S. Treasury Yield Curve & Mortgage-Backed Securities"
      subtitle="Live daily U.S. Treasury Par Yield Curve rates alongside mortgage-backed security mechanics."
      maxWidth="max-w-5xl"
    >
      {/* Golden Rule Callout */}
      <div className="p-4 bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 border border-cyan-500/30 rounded-xl">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-1">
          <Info className="w-4 h-4" />
          The Fundamental Law of Mortgage Bonds
        </div>
        <p className="text-sm font-medium text-white leading-relaxed">
          Mortgage rates do NOT move directly with the Federal Reserve's overnight policy rate—they track <strong>10-Year Treasury yields and Mortgage-Backed Securities (MBS) trading</strong>.
        </p>
        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-300 font-mono">
            <strong>MBS Bond Price UP (Yields Down)</strong> → Mortgage Rates GO DOWN
          </div>
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-300 font-mono">
            <strong>MBS Bond Price DOWN (Yields Up)</strong> → Mortgage Rates GO UP
          </div>
        </div>
      </div>

      {/* Bond & Yield Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* 10Y Treasury */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 block">10-Year US Treasury</span>
              <span className="text-3xl font-bold font-mono text-white tabular-nums">
                {yieldCurve.y10.value.toFixed(2)}%
              </span>
            </div>
            <span
              className={`text-xs font-mono font-semibold px-2 py-0.5 rounded ${
                yieldCurve.y10.change <= 0
                  ? 'text-emerald-400 bg-emerald-500/10'
                  : 'text-rose-400 bg-rose-500/10'
              }`}
            >
              {formatBpsDelta(yieldCurve.y10.change)}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Source: {sources.treasury.provider} (As of {yieldCurve.asOf}). Mortgages price as a spread over this sovereign benchmark.
          </p>
        </div>

        {/* 5Y Treasury */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-slate-400 block">5-Year US Treasury</span>
              <span className="text-3xl font-bold font-mono text-white tabular-nums">
                {yieldCurve.y5.value.toFixed(2)}%
              </span>
            </div>
            <span
              className={`text-xs font-mono font-semibold px-2 py-0.5 rounded ${
                yieldCurve.y5.change <= 0
                  ? 'text-emerald-400 bg-emerald-500/10'
                  : 'text-rose-400 bg-rose-500/10'
              }`}
            >
              {formatBpsDelta(yieldCurve.y5.change)}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Intermediate rate expectations anchor used heavily for pricing 5/1 and 7/1 hybrid ARMs.
          </p>
        </div>

        {/* Live MBB ETF Proxy, Fed MBS Holdings, or UMBS Benchmark */}
        {mbsEtf ? (
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="text-xs text-slate-400 block">iShares MBS ETF (MBB)</span>
                <span className="text-3xl font-bold font-mono text-cyan-400 tabular-nums">
                  ${mbsEtf.price.toFixed(2)}
                </span>
              </div>
              <span
                className={`text-xs font-mono font-semibold px-2 py-0.5 rounded whitespace-nowrap ${
                  mbsEtf.change >= 0
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-rose-400 bg-rose-500/10'
                }`}
              >
                {mbsEtf.change >= 0 ? '+' : '-'}${Math.abs(mbsEtf.change).toFixed(2)} ({mbsEtf.changePercent >= 0 ? '+' : ''}
                {mbsEtf.changePercent.toFixed(2)}%)
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Source: {mbsEtf.source} ({mbsEtf.asOf}).
              {mbsEtf.dayLow !== undefined && mbsEtf.dayHigh !== undefined
                ? ` Intraday range: $${mbsEtf.dayLow.toFixed(2)} – $${mbsEtf.dayHigh.toFixed(2)}.`
                : ' Public agency MBS price proxy.'}
              {fedMbsHoldingsBillions
                ? ` Fed H.4.1 MBS Holdings: $${(fedMbsHoldingsBillions.value / 1000).toFixed(2)}T.`
                : ''}
            </p>
          </div>
        ) : fedMbsHoldingsBillions ? (
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs text-slate-400 block">Fed MBS Holdings (FRED)</span>
                <span className="text-3xl font-bold font-mono text-cyan-400 tabular-nums">
                  ${(fedMbsHoldingsBillions.value / 1000).toFixed(2)}T
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                {fedMbsHoldingsBillions.change >= 0 ? '+' : ''}
                ${fedMbsHoldingsBillions.change}B
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Weekly Federal Reserve H.4.1 balance sheet MBS holdings (As of {fedMbsHoldingsBillions.asOf}).
            </p>
          </div>
        ) : (
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs text-slate-400 block">UMBS 30-Yr 6.0 Coupon</span>
                <span className="text-3xl font-bold font-mono text-cyan-400 tabular-nums">
                  {mbs?.value ?? '100.42'}
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                OTC Ref
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Live intraday TBA MBS coupon ticks require institutional OTC feeds; add FRED_API_KEY for weekly Fed MBS holdings (`WSHOMCB`).
            </p>
          </div>
        )}
      </div>

      {/* Live Yield Curve Anatomy */}
      <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Live U.S. Treasury Par Yield Curve ({yieldCurve.asOf})
          </h3>
          <span className="text-xs font-mono text-cyan-400">
            10Y–2Y Slope: {curveSlopeBps >= 0 ? `+${curveSlopeBps}` : curveSlopeBps} bps
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="text-slate-500 block text-[10px]">2-YEAR YIELD</span>
            <span className="text-lg font-bold text-white">{yieldCurve.y2.value.toFixed(2)}%</span>
            <span className="text-[11px] text-slate-400 block">Fed Policy Gauge</span>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="text-slate-500 block text-[10px]">5-YEAR YIELD</span>
            <span className="text-lg font-bold text-white">{yieldCurve.y5.value.toFixed(2)}%</span>
            <span className="text-[11px] text-slate-400 block">ARM Pricing Anchor</span>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="text-slate-500 block text-[10px]">10-YEAR YIELD</span>
            <span className="text-lg font-bold text-cyan-400">{yieldCurve.y10.value.toFixed(2)}%</span>
            <span className="text-[11px] text-slate-400 block">30Y Mortgage Bellwether</span>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <span className="text-slate-500 block text-[10px]">30-YEAR YIELD</span>
            <span className="text-lg font-bold text-white">{yieldCurve.y30.value.toFixed(2)}%</span>
            <span className="text-[11px] text-slate-400 block">Long-Term Growth/Debt</span>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed pt-1">
          {isInverted
            ? 'The 2-Year yield remains above the 10-Year yield (inverted curve), signaling tighter near-term monetary expectations.'
            : `The yield curve is positively sloped (+${curveSlopeBps} bps between 2Y and 10Y), reflecting normalized term-premium pricing.`}
        </p>
      </div>
    </ModalContainer>
  );
};
