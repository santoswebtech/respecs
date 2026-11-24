import React from 'react';
import { ModalContainer } from './ModalContainer';
import { FED_MEETINGS } from '../../data/economicData';
import { EconomicIndicator } from '../../types';
import { Calendar } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  indicators: EconomicIndicator[];
}

export const FedCalendarModal: React.FC<Props> = ({ isOpen, onClose, indicators }) => {
  const fedFunds = indicators.find((i) => i.id === 'fed-funds');
  const coreCpi = indicators.find((i) => i.id === 'inflation-cpi');
  const unemployment = indicators.find((i) => i.id === 'unemployment');

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Federal Reserve & Monetary Policy"
      title="FOMC Rate Decision Calendar & Macro Dashboard"
      subtitle="Tracking Federal Open Market Committee policy target, Core CPI inflation, unemployment, and macro indicators influencing housing capital."
      maxWidth="max-w-5xl"
    >
      {/* Current Policy Overview */}
      <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950/40 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider block mb-1">
            Current Monetary Stance {fedFunds?.isLive ? `· FRED Live (${fedFunds.asOf})` : ''}
          </span>
          <div className="text-2xl font-bold font-mono text-white">
            Fed Funds Target: {fedFunds?.value ?? '4.75% – 5.00%'}
          </div>
          <span className="text-xs text-slate-400 mt-0.5 block">
            FOMC Policy: Calibrated against Core PCE/CPI disinflation and labor stability
          </span>
        </div>
        <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-xs space-y-1">
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Core CPI Inflation:</span>
            <span className="font-mono text-white font-semibold">
              {coreCpi?.value ?? '3.3%'} YoY (Target: 2.0%)
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Unemployment Rate:</span>
            <span className="font-mono text-white font-semibold">
              {unemployment?.value ?? '4.1%'}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Macro Source:</span>
            <span className="font-mono text-emerald-400 font-semibold">
              {coreCpi?.isLive ? 'FRED BLS Live' : 'Baseline (Add FRED_API_KEY)'}
            </span>
          </div>
        </div>
      </div>

      {/* FOMC Schedule Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          FOMC Meeting Watch & Market Focus
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FED_MEETINGS.map((meeting, idx) => (
            <div
              key={idx}
              className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3 relative overflow-hidden"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm font-bold text-white font-mono">{meeting.date}</span>
                </div>
                <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-md">
                  {meeting.decisionExpected}
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 font-mono">
                  <span className="text-slate-400">25 bps Cut Probability:</span>
                  <span className="text-emerald-400 font-bold">{meeting.probabilities.cut25bps}%</span>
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
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                  <span>Cut 25 bps ({meeting.probabilities.cut25bps}%)</span>
                  <span>Pause/Hold ({meeting.probabilities.pause}%)</span>
                </div>
              </div>

              <div className="text-xs space-y-1 pt-1 border-t border-slate-800/80">
                <span className="text-slate-400 block font-medium">Market Focus:</span>
                <p className="text-slate-300 text-[11px] leading-relaxed">{meeting.keyFocus}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Macro Indicators Roster */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Macro Indicators Influencing Mortgage Capital
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {indicators
            .filter((i) => i.category === 'Macro')
            .map((ind) => (
              <div
                key={ind.id}
                className="p-3.5 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2"
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="text-xs font-semibold text-white">{ind.name}</span>
                  <span className="text-xs font-mono font-bold text-cyan-400 whitespace-nowrap">
                    {ind.value}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{ind.description}</p>
                <div className="text-[11px] text-slate-300 p-2 bg-slate-900 rounded-lg">
                  <strong className="text-cyan-300 block mb-0.5">Why it matters:</strong>
                  {ind.whyItMatters}
                </div>
                {ind.asOf && (
                  <div className="text-[10px] font-mono text-slate-500">
                    {ind.source} · {ind.asOf}
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>
    </ModalContainer>
  );
};
