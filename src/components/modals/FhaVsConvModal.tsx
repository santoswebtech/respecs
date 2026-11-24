import React, { useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { calculateFhaVsConv } from '../../utils/mortgageMath';
import { Check, X, Shield, ArrowRight, DollarSign, Calendar, AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultPrice: number;
  currentRate?: number;
}

export const FhaVsConvModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultPrice,
  currentRate,
}) => {
  const effectiveRate = currentRate ?? 6.84;
  const [homePrice, setHomePrice] = useState<number>(defaultPrice || 450000);
  const [creditScore, setCreditScore] = useState<number>(680);
  const [fhaDownPct, setFhaDownPct] = useState<number>(3.5);
  const [convDownPct, setConvDownPct] = useState<number>(5.0);

  // Sync state whenever selected location changes
  React.useEffect(() => {
    if (defaultPrice) setHomePrice(defaultPrice);
  }, [defaultPrice]);

  const results = calculateFhaVsConv(homePrice, fhaDownPct, convDownPct, effectiveRate, creditScore);

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Loan Program Comparison"
      title="FHA vs Conventional Loan Comparison"
      subtitle="Analyze credit limits, upfront vs monthly mortgage insurance, DTI constraints, and the crucial 78% LTV cancellation rule."
      maxWidth="max-w-5xl"
    >
      {/* Dynamic Controls */}
      <div className="p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Target Purchase Price</span>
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

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Borrower Credit Score</span>
              <span className="font-mono font-semibold text-cyan-400">{creditScore} FICO</span>
            </div>
            <input
              type="range"
              min={580}
              max={800}
              step={10}
              value={creditScore}
              onChange={(e) => setCreditScore(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
              <span>580 (FHA Min)</span>
              <span>680 (Good)</span>
              <span>800 (Tier 1)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Detailed Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* FHA Card */}
        <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider block">
                  Government Backed
                </span>
                <h3 className="text-xl font-bold text-white">FHA Loan</h3>
              </div>
              <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-md">
                3.5% Min Down
              </span>
            </div>

            {/* Total Monthly Payment */}
            <div className="py-4 border-b border-slate-800/80">
              <span className="text-xs text-slate-400 block mb-0.5">Estimated Total Monthly (PITI + MIP)</span>
              <div className="text-3xl font-bold font-mono text-white tabular-nums">
                ${Math.round(results.fha.totalMonthlyPayment).toLocaleString()}
                <span className="text-xs text-slate-400 font-sans font-normal"> /mo</span>
              </div>
            </div>

            {/* Sub-item rows */}
            <div className="py-3 space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Principal & Interest (at {(effectiveRate - 0.25).toFixed(2)}%):</span>
                <span className="font-mono text-slate-200">${Math.round(results.fha.monthlyPI).toLocaleString()}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Upfront MIP (1.75% added to loan):</span>
                <span className="font-mono text-amber-400">+${Math.round(results.fha.upfrontMip).toLocaleString()}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Monthly MIP (0.55% annual / 12):</span>
                <span className="font-mono text-amber-400">${Math.round(results.fha.monthlyMIP).toLocaleString()}/mo</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Minimum Down Payment:</span>
                <span className="font-mono text-slate-200">
                  ${Math.round(results.fha.downPaymentAmount).toLocaleString()} ({fhaDownPct}%)
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Maximum DTI Allowed:</span>
                <span className="font-mono text-emerald-400 font-semibold">{results.fha.maxDti}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Minimum FICO Score:</span>
                <span className="font-mono text-slate-200">{results.fha.minCreditScore} FICO</span>
              </div>

              <div className="flex justify-between py-1">
                <span className="text-slate-400">MIP Duration:</span>
                <span className="font-mono text-rose-400 font-semibold">{results.fha.miDuration}</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-300 mt-2 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              10-Year MIP paid: <strong>${Math.round(results.fha.totalMiPaid10Years).toLocaleString()}</strong>. MIP never cancels on its own if under 10% down; you must refinance to remove it.
            </span>
          </div>
        </div>

        {/* Conventional Card */}
        <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider block">
                  Fannie Mae / Freddie Mac
                </span>
                <h3 className="text-xl font-bold text-white">Conventional Loan</h3>
              </div>
              <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 rounded-md">
                3%–5% Min Down
              </span>
            </div>

            {/* Total Monthly Payment */}
            <div className="py-4 border-b border-slate-800/80">
              <span className="text-xs text-slate-400 block mb-0.5">Estimated Total Monthly (PITI + PMI)</span>
              <div className="text-3xl font-bold font-mono text-white tabular-nums">
                ${Math.round(results.conv.totalMonthlyPayment).toLocaleString()}
                <span className="text-xs text-slate-400 font-sans font-normal"> /mo</span>
              </div>
            </div>

            {/* Sub-item rows */}
            <div className="py-3 space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Principal & Interest (at {effectiveRate.toFixed(2)}%):</span>
                <span className="font-mono text-slate-200">${Math.round(results.conv.monthlyPI).toLocaleString()}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Upfront Fee:</span>
                <span className="font-mono text-emerald-400 font-semibold">$0 (No upfront fee!)</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Monthly PMI (based on {creditScore} FICO):</span>
                <span className="font-mono text-slate-200">${Math.round(results.conv.monthlyPMI).toLocaleString()}/mo</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Minimum Down Payment:</span>
                <span className="font-mono text-slate-200">
                  ${Math.round(results.conv.downPaymentAmount).toLocaleString()} ({convDownPct}%)
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Maximum DTI Allowed:</span>
                <span className="font-mono text-slate-200">{results.conv.maxDti}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Minimum FICO Score:</span>
                <span className="font-mono text-slate-200">{results.conv.minCreditScore} FICO</span>
              </div>

              <div className="flex justify-between py-1">
                <span className="text-slate-400">PMI Cancellation Milestone:</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  Auto-cancels at 78% LTV (~Month {results.conv.pmiCancellationMonth})
                </span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-xs text-emerald-300 mt-2 flex items-start gap-2">
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              10-Year PMI paid: <strong>${Math.round(results.conv.totalMiPaid10Years).toLocaleString()}</strong>. Drops off automatically after ~{Math.round(results.conv.pmiCancellationMonth / 12)} years, saving ${(Math.round(results.fha.totalMiPaid10Years - results.conv.totalMiPaid10Years)).toLocaleString()} over FHA!
            </span>
          </div>
        </div>
      </div>

      {/* Decision Engine Summary */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
        <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Underwriter Recommendation Matrix
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="p-3 bg-slate-950/60 rounded-lg">
            <strong className="text-amber-400 block mb-1">Choose FHA If:</strong>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Credit score is below 680 (PMI on conventional becomes expensive).</li>
              <li>Your total debt-to-income (DTI) ratio is between 46% and 56.9%.</li>
              <li>You only have 3.5% down payment and lower cash reserves.</li>
            </ul>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-lg">
            <strong className="text-cyan-400 block mb-1">Choose Conventional If:</strong>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Credit score is 680 or higher (PMI rates drop dramatically).</li>
              <li>You want to eliminate mortgage insurance once you hit 20%–22% equity without refinancing.</li>
              <li>You want to avoid the 1.75% upfront fee ($7k–$15k) added to the loan balance.</li>
            </ul>
          </div>
        </div>
      </div>
    </ModalContainer>
  );
};
