import React, { useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { calculateBuydown, calculateMonthlyPayment } from '../../utils/mortgageMath';
import { Calculator, ArrowRight, ShieldCheck, DollarSign, Sparkles, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultHomePrice: number;
  currentRate: number;
}

export const BuydownCalculatorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultHomePrice,
  currentRate,
}) => {
  const [homePrice, setHomePrice] = useState<number>(defaultHomePrice || 480000);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(5);
  const [noteRate, setNoteRate] = useState<number>(currentRate || 6.84);
  const [buydownType, setBuydownType] = useState<'2-1' | '1-0'>('2-1');

  // Sync state whenever selected location or current rate changes
  React.useEffect(() => {
    if (defaultHomePrice) setHomePrice(defaultHomePrice);
  }, [defaultHomePrice]);

  React.useEffect(() => {
    if (currentRate) setNoteRate(currentRate);
  }, [currentRate]);

  const buydown = calculateBuydown(homePrice, downPaymentPct, noteRate);
  const downPaymentAmount = (homePrice * downPaymentPct) / 100;
  const loanAmount = homePrice - downPaymentAmount;

  // 1-0 buydown calculations if selected
  const year1Rate10 = Math.max(0.5, noteRate - 1.0);
  const year1MonthlyPI10 = calculateMonthlyPayment(loanAmount, year1Rate10, 30);
  const year1Savings10 = buydown.noteMonthlyPI - year1MonthlyPI10;
  const totalCost10 = year1Savings10 * 12;

  const activeCost = buydownType === '2-1' ? buydown.totalConcessionCost : totalCost10;

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Mortgage Payment Scenario Simulator"
      title="Interest Rate Buydown Calculator"
      subtitle="Model how seller-paid temporary rate buydowns dramatically reduce monthly payments during the first 1–2 years versus permanent discount points."
      maxWidth="max-w-5xl"
    >
      {/* Controls & Inputs */}
      <div className="p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-cyan-400" />
            Scenario Parameters
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Buydown Structure:</span>
            <div className="flex p-0.5 bg-slate-900 border border-slate-700/80 rounded-lg">
              <button
                onClick={() => setBuydownType('2-1')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  buydownType === '2-1'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2-1 Buydown (-2% / -1%)
              </button>
              <button
                onClick={() => setBuydownType('1-0')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  buydownType === '1-0'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1-0 Buydown (-1% Year 1)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Home Price Input */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Purchase Price</span>
              <span className="font-mono font-semibold text-white">${homePrice.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={150000}
              max={1500000}
              step={5000}
              value={homePrice}
              onChange={(e) => setHomePrice(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>$150k</span>
              <span>$750k</span>
              <span>$1.5M</span>
            </div>
          </div>

          {/* Down Payment % */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Down Payment ({downPaymentPct}%)</span>
              <span className="font-mono font-semibold text-white">${Math.round(downPaymentAmount).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 mb-1.5">
              {[3, 5, 10, 20].map((pct) => (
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
            <span className="text-[11px] text-slate-500 block font-mono">
              Loan Amount: ${Math.round(loanAmount).toLocaleString()}
            </span>
          </div>

          {/* Base Note Rate */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Standard Note Rate</span>
              <span className="font-mono font-semibold text-white">{noteRate.toFixed(2)}%</span>
            </div>
            <input
              type="range"
              min={5.0}
              max={8.5}
              step={0.125}
              value={noteRate}
              onChange={(e) => setNoteRate(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>5.0%</span>
              <span>6.75%</span>
              <span>8.5%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Step Progression */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Month-by-Month Payment Schedule
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Year 1 Card */}
          <div className="p-4 bg-gradient-to-b from-cyan-950/30 to-slate-900 border border-cyan-500/30 rounded-xl relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
              <span>Year 1 (Months 1–12)</span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                {buydownType === '2-1' ? buydown.year1Rate.toFixed(2) : year1Rate10.toFixed(2)}% Rate
              </span>
            </div>
            <div className="text-3xl font-bold font-mono text-white tabular-nums mb-1">
              ${Math.round(buydownType === '2-1' ? buydown.year1MonthlyPI : year1MonthlyPI10).toLocaleString()}
              <span className="text-xs text-slate-400 font-sans font-normal"> /mo P&I</span>
            </div>
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs text-emerald-300 font-medium">
              Save ${Math.round(buydownType === '2-1' ? buydown.year1MonthlySavings : year1Savings10).toLocaleString()}/mo
              <span className="text-slate-400 block text-[11px] mt-0.5 font-normal">
                (${Math.round(buydownType === '2-1' ? buydown.year1TotalSavings : totalCost10).toLocaleString()} total savings in Year 1)
              </span>
            </div>
          </div>

          {/* Year 2 Card */}
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-300 font-semibold mb-2">
              <span>Year 2 (Months 13–24)</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                {buydownType === '2-1' ? buydown.year2Rate.toFixed(2) : noteRate.toFixed(2)}% Rate
              </span>
            </div>
            <div className="text-3xl font-bold font-mono text-white tabular-nums mb-1">
              ${Math.round(buydownType === '2-1' ? buydown.year2MonthlyPI : buydown.noteMonthlyPI).toLocaleString()}
              <span className="text-xs text-slate-400 font-sans font-normal"> /mo P&I</span>
            </div>
            {buydownType === '2-1' ? (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs text-emerald-300 font-medium">
                Save ${Math.round(buydown.year2MonthlySavings).toLocaleString()}/mo
                <span className="text-slate-400 block text-[11px] mt-0.5 font-normal">
                  (${Math.round(buydown.year2TotalSavings).toLocaleString()} total savings in Year 2)
                </span>
              </div>
            ) : (
              <div className="p-2.5 bg-slate-800/40 rounded-lg text-xs text-slate-400">
                Returns to regular note rate in Year 2
              </div>
            )}
          </div>

          {/* Year 3-30 Card */}
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2">
              <span>Years 3–30 (Final Note Rate)</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                {noteRate.toFixed(2)}% Note Rate
              </span>
            </div>
            <div className="text-3xl font-bold font-mono text-slate-200 tabular-nums mb-1">
              ${Math.round(buydown.noteMonthlyPI).toLocaleString()}
              <span className="text-xs text-slate-400 font-sans font-normal"> /mo P&I</span>
            </div>
            <div className="p-2.5 bg-slate-800/40 rounded-lg text-xs text-slate-400 leading-relaxed">
              Standard principal and interest payment. Most buyers refinance before or during Year 3 if market rates improve.
            </div>
          </div>
        </div>
      </div>

      {/* Concession & Comparison Deep Dive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Total Cost to Seller / Escrow */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
            Seller Concession Funding
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-emerald-400 tabular-nums">
              ${Math.round(activeCost).toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">
              ({((activeCost / homePrice) * 100).toFixed(2)}% of purchase price)
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            The entire ${Math.round(activeCost).toLocaleString()} is typically credited by the seller or homebuilder at closing and held in an FDIC-insured lender escrow account. Each month, the lender automatically withdraws the difference.
          </p>
          <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>If the buyer refinances in Year 1 or 2, unspent escrow funds are applied to principal reduction!</span>
          </div>
        </div>

        {/* Temporary Buydown vs Permanent Points */}
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
            Versus Permanent Discount Points
          </span>
          <p className="text-xs text-slate-400 leading-relaxed">
            If the same ${Math.round(activeCost).toLocaleString()} were spent on permanent points (~{((activeCost / loanAmount) * 1).toFixed(2)} pts), the permanent rate would only drop to ~<strong>{buydown.permanentPointsRate.toFixed(2)}%</strong>, saving only <strong>${Math.round(buydown.permanentPointsMonthlySavings).toLocaleString()}/mo</strong>.
          </p>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Break-even time for permanent points:</span>
              <span className="font-mono font-semibold text-amber-400">{buydown.permanentBreakEvenMonths} months (~{(buydown.permanentBreakEvenMonths / 12).toFixed(1)} years)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">2-Year Cash Savings with 2-1 Buydown:</span>
              <span className="font-mono font-semibold text-emerald-400">${Math.round(buydown.totalConcessionCost).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">2-Year Cash Savings with Permanent Points:</span>
              <span className="font-mono text-slate-300">${Math.round(buydown.permanentPointsMonthlySavings * 24).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </ModalContainer>
  );
};
