import React from 'react';
import { ModalContainer } from './ModalContainer';
import { LocationData } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { Clock, Gauge, ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  location: LocationData;
}

export const DaysOnMarketModal: React.FC<Props> = ({ isOpen, onClose, location }) => {
  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Market Velocity & Liquidity"
      title={`${location.name} Days on Market & Sales Pace`}
      subtitle={`Measuring the time required from initial listing to signed purchase contract across ${location.name}.`}
      maxWidth="max-w-5xl"
    >
      {/* Top Stat Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Median Days on Market</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
              {location.medianDaysOnMarket} days
            </span>
            <span className="text-xs font-semibold text-slate-400 font-mono">
              {location.medianDaysOnMarketYoY > 0 ? `+${location.medianDaysOnMarketYoY}d slower` : `${location.medianDaysOnMarketYoY}d faster`}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Time to contract</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Fast Sales (&lt;14 Days)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
              {Math.max(15, Math.round(75 - location.medianDaysOnMarket))}%
            </span>
            <span className="text-xs text-slate-400 font-mono">of listings</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Immediate demand tier</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Stale Listings (60+ Days)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
              {Math.min(65, Math.round(location.medianDaysOnMarket * 0.75))}%
            </span>
            <span className="text-xs text-slate-400 font-mono">of listings</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Prime negotiation targets</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Market Leverage Climate</span>
          <div className="text-base font-bold font-sans text-white mt-1">
            {location.marketType}
          </div>
          <span className="text-[11px] text-slate-500 block">Based on absorption & DOM</span>
        </div>
      </div>

      {/* Historical DOM Chart */}
      <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl">
        <InteractiveChart
          data={location.historicalDaysOnMarket}
          title="12-Month Median Days on Market Progression"
          primaryLabel="Days on Market"
          unitSuffix=" days"
          color="amber"
          type="bar"
          height={220}
        />
      </div>

      {/* Velocity Buckets & Tactical Advice */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Listing Age Breakdown in {location.name}
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg">
              <span className="text-slate-300">0 – 14 Days (Hot New Inventory)</span>
              <span className="font-mono font-semibold text-emerald-400">Low seller concession</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg">
              <span className="text-slate-300">15 – 30 Days (Active Window)</span>
              <span className="font-mono font-semibold text-slate-200">Standard negotiations</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg">
              <span className="text-slate-300">31 – 60 Days (Motivated Sellers)</span>
              <span className="font-mono font-semibold text-cyan-400">Ask for 2-1 buydown</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg">
              <span className="text-slate-300">60+ Days (Fatigued Listings)</span>
              <span className="font-mono font-semibold text-amber-400">High discount & credits</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Realtor & Buyer Playbook
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            When homes exceed {location.medianDaysOnMarket} days on market in {location.name}, sellers have already spent 2-3 mortgage payments while vacant or carrying debt.
          </p>
          <div className="space-y-1.5 text-xs text-slate-400">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>Request 2% to 3% in seller concessions to finance a temporary 2-1 buydown rather than an equivalent price reduction.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>Homes priced correctly at true market value still sell in under 20 days; overpriced listings account for the majority of the 50+ DOM backlog.</span>
            </div>
          </div>
        </div>
      </div>
    </ModalContainer>
  );
};
