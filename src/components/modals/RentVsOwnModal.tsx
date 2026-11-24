import React, { useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { calculateRentVsOwn } from '../../utils/mortgageMath';
import { Home, Key, TrendingUp, Sparkles, Building, ArrowUpRight } from 'lucide-react';
import { InteractiveChart } from '../InteractiveChart';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultPrice: number;
  defaultRent: number;
  locationName: string;
  currentRate?: number;
}

export const RentVsOwnModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultPrice,
  defaultRent,
  locationName,
  currentRate,
}) => {
  const [homePrice, setHomePrice] = useState<number>(defaultPrice || 480000);
  const [startingRent, setStartingRent] = useState<number>(defaultRent || 2250);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(10);
  const [interestRate, setInterestRate] = useState<number>(currentRate ?? 6.84);
  const [appreciationPct, setAppreciationPct] = useState<number>(3.5);
  const [rentInflationPct, setRentInflationPct] = useState<number>(3.5);

  // Sync state whenever selected location or live rate changes
  React.useEffect(() => {
    if (defaultPrice) setHomePrice(defaultPrice);
    if (defaultRent) setStartingRent(defaultRent);
  }, [defaultPrice, defaultRent]);

  React.useEffect(() => {
    if (currentRate) setInterestRate(Number(currentRate.toFixed(2)));
  }, [currentRate]);

  const { projections, oneYearAdvantage, fiveYearAdvantage, tenYearAdvantage, initialMonthlyOwnPITI } =
    calculateRentVsOwn(
      homePrice,
      downPaymentPct,
      interestRate,
      startingRent,
      appreciationPct,
      rentInflationPct
    );

  const chartData = projections.map((p) => ({
    date: `Yr ${p.year}`,
    value: Math.round(p.homeEquity),
    secondaryValue: Math.round(p.rentCumulativeCost),
  }));

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Wealth Accumulation Calculator"
      title={`Rent vs. Own Financial Model · ${locationName}`}
      subtitle="Compare the true wealth divergence between paying monthly landlord rent versus building home equity and appreciation over 1, 5, and 10 years."
      maxWidth="max-w-5xl"
    >
      {/* Parameter Controls */}
      <div className="p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Home Price */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Home Purchase Price</span>
              <span className="font-mono font-semibold text-white">${homePrice.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={150000}
              max={1200000}
              step={10000}
              value={homePrice}
              onChange={(e) => setHomePrice(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>$150k</span>
              <span>$600k</span>
              <span>$1.2M</span>
            </div>
          </div>

          {/* Current Market Rent */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Current Monthly Rent</span>
              <span className="font-mono font-semibold text-white">${startingRent.toLocaleString()}/mo</span>
            </div>
            <input
              type="range"
              min={1000}
              max={6000}
              step={50}
              value={startingRent}
              onChange={(e) => setStartingRent(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>$1,000</span>
              <span>$3,500</span>
              <span>$6,000</span>
            </div>
          </div>

          {/* Down Payment % */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Down Payment ({downPaymentPct}%)</span>
              <span className="font-mono font-semibold text-cyan-400">
                ${Math.round((homePrice * downPaymentPct) / 100).toLocaleString()}
              </span>
            </div>
            <div className="flex gap-2">
              {[5, 10, 15, 20].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setDownPaymentPct(pct)}
                  className={`flex-1 py-1 text-xs font-mono rounded border transition-colors ${
                    downPaymentPct === pct
                      ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Assumption toggles */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>Mortgage Rate:</span>
            <input
              type="number"
              step="0.125"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-16 px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-white font-mono text-xs"
            />
            <span>%</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Annual Home Appreciation:</span>
            <input
              type="number"
              step="0.5"
              value={appreciationPct}
              onChange={(e) => setAppreciationPct(Number(e.target.value))}
              className="w-16 px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-white font-mono text-xs"
            />
            <span>%</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Annual Rent Inflation:</span>
            <input
              type="number"
              step="0.5"
              value={rentInflationPct}
              onChange={(e) => setRentInflationPct(Number(e.target.value))}
              className="w-16 px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-white font-mono text-xs"
            />
            <span>%</span>
          </div>
        </div>
      </div>

      {/* 1-Yr, 5-Yr, 10-Yr Milestone Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1 Year */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs font-semibold text-slate-400 block mb-1">Year 1 Milestone</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-white mb-2">
            ${Math.round(projections[0]?.homeEquity ?? 0).toLocaleString()}
            <span className="text-xs font-sans text-slate-400 font-normal"> Home Equity</span>
          </div>
          <div className="space-y-1 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
            <div className="flex justify-between">
              <span>1-Yr Total Rent Paid:</span>
              <span className="font-mono text-rose-400">${Math.round(projections[0]?.rentCumulativeCost ?? 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Appreciation Gain:</span>
              <span className="font-mono text-emerald-400">+${Math.round(homePrice * (appreciationPct / 100)).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* 5 Years */}
        <div className="p-4 bg-gradient-to-b from-cyan-950/20 to-slate-950 border border-cyan-500/30 rounded-xl relative overflow-hidden">
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider block mb-1">
            5-Year Wealth Milestone
          </span>
          <div className="text-3xl font-bold font-mono tabular-nums text-cyan-300 mb-2">
            +${Math.round(fiveYearAdvantage).toLocaleString()}
          </div>
          <div className="space-y-1 text-xs text-slate-300 border-t border-slate-800/80 pt-2">
            <div className="flex justify-between">
              <span>Home Equity Accumulated:</span>
              <span className="font-mono font-semibold text-white">
                ${Math.round(projections[4]?.homeEquity ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Cumulative Rent Paid:</span>
              <span className="font-mono text-rose-400">
                ${Math.round(projections[4]?.rentCumulativeCost ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* 10 Years */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider block mb-1">
            10-Year Generational Equity
          </span>
          <div className="text-3xl font-bold font-mono tabular-nums text-emerald-400 mb-2">
            +${Math.round(tenYearAdvantage).toLocaleString()}
          </div>
          <div className="space-y-1 text-xs text-slate-400 border-t border-slate-800/80 pt-2">
            <div className="flex justify-between">
              <span>Projected Home Value:</span>
              <span className="font-mono text-slate-200">
                ${Math.round(projections[9]?.homeValue ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span>10-Yr Total Rent Dissipated:</span>
              <span className="font-mono text-rose-400">
                ${Math.round(projections[9]?.rentCumulativeCost ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Progression Chart */}
      <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl">
        <InteractiveChart
          data={chartData}
          title="10-Year Cumulative Home Equity vs Cumulative Rent Spent"
          primaryLabel="Home Equity Built"
          secondaryLabel="Rent Spent"
          color="emerald"
          unitPrefix="$"
          height={240}
        />
      </div>

      {/* Summary table */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-xs space-y-2">
        <strong className="text-white block">Key Economic Takeaway:</strong>
        <p className="text-slate-300 leading-relaxed">
          While buying starts with higher initial monthly out-of-pocket (${Math.round(initialMonthlyOwnPITI).toLocaleString()} PITI vs ${startingRent.toLocaleString()} rent), <strong>100% of rent is non-recoverable expense</strong> with zero residual value. By year 5, property appreciation and principal curtailment generate over <strong>${Math.round(projections[4]?.homeEquity ?? 0).toLocaleString()}</strong> in liquid net worth, heavily outpacing continuing to rent.
        </p>
      </div>
    </ModalContainer>
  );
};
