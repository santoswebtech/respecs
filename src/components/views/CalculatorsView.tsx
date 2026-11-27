import React, { useEffect, useState } from 'react';
import { CalculatorsTab, LocationData } from '../../types';
import {
  calculateBuydown,
  calculateMonthlyPayment,
  calculateRentVsOwn,
  calculateSideBySideLoans,
} from '../../utils/mortgageMath';
import { InteractiveChart } from '../InteractiveChart';
import { Check, ChevronDown, Info } from 'lucide-react';

interface Props {
  activeTab: CalculatorsTab;
  onChangeTab: (tab: CalculatorsTab) => void;
  locations: LocationData[];
  currentLocation: LocationData;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  live30YearRate: number;
}

const TABS: Array<{ id: CalculatorsTab; label: string }> = [
  { id: 'rent_vs_own', label: 'Rent vs Own' },
  { id: 'mortgage_calc', label: 'Mortgage Calc (Conv, FHA, VA)' },
  { id: 'rate_buydown', label: 'Rate Buydown' },
  { id: 'side_by_side', label: 'Side-by-Side Payment Comparison' },
];

export const CalculatorsView: React.FC<Props> = ({
  activeTab,
  onChangeTab,
  locations,
  currentLocation,
  selectedLocationId,
  onSelectLocation,
  live30YearRate,
}) => {
  const [homePrice, setHomePrice] = useState<number>(currentLocation.medianListingPrice);
  const [monthlyRent, setMonthlyRent] = useState<number>(
    currentLocation.medianGrossRent ?? currentLocation.averageRent
  );
  const [noteRate, setNoteRate] = useState<number>(Number(live30YearRate.toFixed(2)));
  const [creditScore, setCreditScore] = useState<number>(700);
  const [downPct, setDownPct] = useState<number>(5);
  const [appreciationPct, setAppreciationPct] = useState<number>(
    currentLocation.appreciationAssumption ?? 3.5
  );
  const [rentInflationPct, setRentInflationPct] = useState<number>(
    currentLocation.rentInflationAssumption ?? 3.5
  );
  const [hoaMonthly, setHoaMonthly] = useState<number>(85);
  const [taxRatePct, setTaxRatePct] = useState<number>(
    currentLocation.propertyTaxRate ?? 1.15
  );
  const [insuranceAnnual, setInsuranceAnnual] = useState<number>(1500);
  const [selectedLoanType, setSelectedLoanType] = useState<'conventional' | 'fha' | 'va'>(
    'conventional'
  );
  const [vaExempt, setVaExempt] = useState<boolean>(false);

  useEffect(() => {
    setHomePrice(currentLocation.medianListingPrice);
    setMonthlyRent(currentLocation.medianGrossRent ?? currentLocation.averageRent);
    setAppreciationPct(currentLocation.appreciationAssumption ?? 3.5);
    setRentInflationPct(currentLocation.rentInflationAssumption ?? 3.5);
    setTaxRatePct(currentLocation.propertyTaxRate ?? 1.15);
  }, [currentLocation]);

  useEffect(() => {
    if (live30YearRate) {
      setNoteRate(Number(live30YearRate.toFixed(2)));
    }
  }, [live30YearRate]);

  // Rent vs Own computations
  const rentVsOwn = calculateRentVsOwn(
    homePrice,
    downPct,
    noteRate,
    monthlyRent,
    appreciationPct,
    rentInflationPct,
    taxRatePct / 100,
    insuranceAnnual
  );
  const rentChartData = rentVsOwn.projections.map((p) => ({
    date: `Yr ${p.year}`,
    value: Math.round(p.homeEquity),
    secondaryValue: Math.round(p.rentCumulativeCost),
  }));

  // Buydown computations
  const buydown = calculateBuydown(homePrice, downPct, noteRate);

  // Side-by-Side Loan computations (Conv, FHA, VA, Buydown)
  const sideBySideLoans = calculateSideBySideLoans(
    homePrice,
    noteRate,
    creditScore,
    taxRatePct / 100,
    insuranceAnnual,
    hoaMonthly,
    Math.max(3, downPct),
    Math.max(3.5, downPct === 0 ? 3.5 : Math.min(downPct, 10)),
    selectedLoanType === 'va' ? downPct : 0,
    vaExempt
  );

  // Active Single Mortgage Calc snapshot (Conv, FHA, or VA)
  const activeDown =
    selectedLoanType === 'va'
      ? downPct
      : selectedLoanType === 'fha'
      ? Math.max(3.5, downPct)
      : Math.max(3, downPct);
  const baseLoan = Math.max(0, homePrice * (1 - activeDown / 100));
  const financedFee =
    selectedLoanType === 'fha'
      ? baseLoan * 0.0175
      : selectedLoanType === 'va' && !vaExempt
      ? baseLoan * (activeDown >= 10 ? 0.0125 : activeDown >= 5 ? 0.015 : 0.0215)
      : 0;
  const totalLoan = baseLoan + financedFee;
  const calcRate =
    selectedLoanType === 'va'
      ? Math.max(2, noteRate - 0.35)
      : selectedLoanType === 'fha'
      ? Math.max(2, noteRate - 0.25)
      : noteRate;
  const calcPI = calculateMonthlyPayment(totalLoan, calcRate, 30);
  const calcMI =
    selectedLoanType === 'va'
      ? 0
      : selectedLoanType === 'fha'
      ? (baseLoan * 0.0055) / 12
      : activeDown >= 20
      ? 0
      : (baseLoan * (creditScore >= 740 ? 0.0038 : creditScore >= 700 ? 0.0052 : 0.0075)) / 12;
  const calcTax = (homePrice * (taxRatePct / 100)) / 12;
  const calcIns = insuranceAnnual / 12;
  const calcTotalMonthly = calcPI + calcMI + calcTax + calcIns + hoaMonthly;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs font-semibold text-cyan-400">Calculators</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Interactive Mortgage & Wealth Modeling Suite
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pre-filled with live {noteRate.toFixed(2)}% 30Y rate & {currentLocation.name} median price (${currentLocation.medianListingPrice.toLocaleString()}).
          </p>
        </div>

        <div className="relative w-fit">
          <select
            aria-label="Select metro defaults"
            value={selectedLocationId}
            onChange={(e) => onSelectLocation(e.target.value)}
            className="appearance-none bg-slate-900 border border-slate-700 hover:border-cyan-500 rounded-xl px-3.5 py-2 pr-8 text-xs font-semibold text-white cursor-pointer"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id} className="bg-slate-900">
                {loc.name}, {loc.state} Defaults
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Submenu Segmented Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl w-fit">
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

      {/* Shared Primary Sliders */}
      <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-5">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Purchase Price</span>
            <span className="font-mono font-bold text-white tabular-nums">
              ${homePrice.toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={150000}
            max={1500000}
            step={10000}
            value={homePrice}
            onChange={(e) => setHomePrice(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">30Y Note Rate</span>
            <span className="font-mono font-bold text-cyan-400 tabular-nums">
              {noteRate.toFixed(2)}%
            </span>
          </div>
          <input
            type="range"
            min={4.0}
            max={9.5}
            step={0.05}
            value={noteRate}
            onChange={(e) => setNoteRate(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Down Payment ({downPct}%)</span>
            <span className="font-mono font-bold text-white tabular-nums">
              ${Math.round((homePrice * downPct) / 100).toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            step={0.5}
            value={downPct}
            onChange={(e) => setDownPct(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Credit Score</span>
            <span className="font-mono font-bold text-white tabular-nums">
              {creditScore} FICO
            </span>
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
        </div>
      </div>

      {/* Submenu 1: Rent vs Own */}
      {activeTab === 'rent_vs_own' && (
        <div className="space-y-6">
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Monthly Landlord Rent</span>
                <span className="font-mono font-bold text-white">${monthlyRent.toLocaleString()}/mo</span>
              </div>
              <input
                type="range"
                min={1000}
                max={6500}
                step={50}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Home Appreciation (Annual)</span>
                <span className="font-mono font-bold text-emerald-400">{appreciationPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={appreciationPct}
                onChange={(e) => setAppreciationPct(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Annual Rent Inflation</span>
                <span className="font-mono font-bold text-rose-400">{rentInflationPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={rentInflationPct}
                onChange={(e) => setRentInflationPct(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          {currentLocation.calculatorAssumptionsProvider && (
            <div className="px-5 pb-5 -mt-4 text-[10px] text-slate-500 font-mono">
              Live defaults: {currentLocation.calculatorAssumptionsProvider}
              {currentLocation.calculatorAssumptionsAsOf
                ? ` · ${currentLocation.calculatorAssumptionsAsOf}`
                : ''}
              . You can override every value below.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono tabular-nums">
            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
              <span className="text-xs font-sans text-slate-400 block mb-1">Year 1 Home Equity</span>
              <div className="text-2xl font-bold text-white">
                ${Math.round(rentVsOwn.projections[0]?.homeEquity ?? 0).toLocaleString()}
              </div>
              <span className="text-xs text-rose-400">
                vs ${Math.round(rentVsOwn.projections[0]?.rentCumulativeCost ?? 0).toLocaleString()} rent spent
              </span>
            </div>

            <div className="p-5 bg-slate-900/80 border border-cyan-500/40 rounded-2xl">
              <span className="text-xs font-sans text-cyan-400 font-semibold block mb-1">
                5-Year Net Wealth Advantage
              </span>
              <div className="text-3xl font-bold text-cyan-300">
                +${Math.round(rentVsOwn.fiveYearAdvantage).toLocaleString()}
              </div>
              <span className="text-xs text-slate-300">
                Equity: ${Math.round(rentVsOwn.projections[4]?.homeEquity ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
              <span className="text-xs font-sans text-emerald-400 font-semibold block mb-1">
                10-Year Net Wealth Advantage
              </span>
              <div className="text-3xl font-bold text-emerald-400">
                +${Math.round(rentVsOwn.tenYearAdvantage).toLocaleString()}
              </div>
              <span className="text-xs text-slate-400">
                Home Value: ${Math.round(rentVsOwn.projections[9]?.homeValue ?? 0).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
            <InteractiveChart
              data={rentChartData}
              title="10-Year Accumulated Home Equity vs Cumulative Rent Paid"
              primaryLabel="Home Equity"
              secondaryLabel="Rent Spent"
              unitPrefix="$"
              color="emerald"
              height={250}
            />
          </div>
        </div>
      )}

      {/* Submenu 2: Mortgage Calc (Conv, FHA, VA) */}
      {activeTab === 'mortgage_calc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-4">
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-2">
                Select Loan Program
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['conventional', 'fha', 'va'] as const).map((lt) => (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => setSelectedLoanType(lt)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedLoanType === lt
                        ? 'bg-cyan-400 border-cyan-400 text-slate-950'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {lt === 'conventional' ? 'Conventional' : lt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">
                  Property Tax %
                  {currentLocation.propertyTaxRate !== undefined
                    ? ` · Census ACS ${currentLocation.demographicsAsOf ?? ''}`
                    : ' · Reference'}
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={taxRatePct}
                  onChange={(e) => setTaxRatePct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Insurance $/yr</label>
                <input
                  type="number"
                  step="100"
                  value={insuranceAnnual}
                  onChange={(e) => setInsuranceAnnual(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">HOA $/mo</label>
                <input
                  type="number"
                  step="25"
                  value={hoaMonthly}
                  onChange={(e) => setHoaMonthly(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono"
                />
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              Property tax, insurance, and HOA are reference assumptions until a verified
              property-level source is connected.
            </p>

            {selectedLoanType === 'va' && (
              <label className="flex items-center gap-2 text-xs text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={vaExempt}
                  onChange={(e) => setVaExempt(e.target.checked)}
                  className="accent-cyan-400"
                />
                <span>VA Funding Fee Exempt (service-connected disability)</span>
              </label>
            )}

            <div className="p-3 bg-slate-950/70 rounded-xl text-xs text-slate-400 flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                {selectedLoanType === 'conventional'
                  ? `Conventional uses ${activeDown}% min down and auto-cancels PMI at 78% LTV.`
                  : selectedLoanType === 'fha'
                  ? `FHA uses ${activeDown}% down, finances 1.75% upfront MIP ($${Math.round(financedFee).toLocaleString()}), and carries ~0.25% lower base rate.`
                  : `VA permits ${activeDown}% down with zero monthly mortgage insurance${vaExempt ? ' and 0% funding fee' : ` and $${Math.round(financedFee).toLocaleString()} financed funding fee`}.`}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-800">
              <div>
                <span className="text-xs font-semibold text-cyan-400 block">
                  Estimated Total Monthly Payment (PITI + HOA)
                </span>
                <div className="text-4xl font-bold font-mono text-white tabular-nums mt-1">
                  ${Math.round(calcTotalMonthly).toLocaleString()}
                  <span className="text-sm font-sans font-normal text-slate-400"> /mo</span>
                </div>
              </div>
              <div className="text-right font-mono text-xs tabular-nums">
                <div className="text-slate-400">Total Loan Amount</div>
                <div className="text-lg font-bold text-white">
                  ${Math.round(totalLoan).toLocaleString()}
                </div>
                <div className="text-cyan-400">Note Rate: {calcRate.toFixed(2)}%</div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="font-sans text-slate-300">Principal & Interest (30Y Fixed)</span>
                <span className="text-white font-semibold">${Math.round(calcPI).toLocaleString()}/mo</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="font-sans text-slate-300">
                  {selectedLoanType === 'fha'
                    ? 'Monthly FHA MIP (0.55%)'
                    : selectedLoanType === 'va'
                    ? 'Monthly Mortgage Insurance (VA = $0)'
                    : 'Monthly Private Mortgage Insurance (PMI)'}
                </span>
                <span className="text-amber-300 font-semibold">${Math.round(calcMI).toLocaleString()}/mo</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="font-sans text-slate-300">Estimated Property Taxes ({taxRatePct}%)</span>
                <span className="text-slate-200">${Math.round(calcTax).toLocaleString()}/mo</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="font-sans text-slate-300">Homeowners Insurance</span>
                <span className="text-slate-200">${Math.round(calcIns).toLocaleString()}/mo</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="font-sans text-slate-300">HOA / Community Dues</span>
                <span className="text-slate-200">${Math.round(hoaMonthly).toLocaleString()}/mo</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 3: Rate Buydown */}
      {activeTab === 'rate_buydown' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono tabular-nums">
            <div className="p-5 bg-slate-900/80 border border-cyan-500/40 rounded-2xl space-y-2">
              <span className="text-xs font-sans font-semibold text-cyan-400 block">
                Year 1 Payment ({buydown.year1Rate.toFixed(2)}%)
              </span>
              <div className="text-3xl font-bold text-white">
                ${Math.round(buydown.year1MonthlyPI).toLocaleString()}/mo
              </div>
              <span className="text-xs text-emerald-400 block">
                Saves ${Math.round(buydown.year1MonthlySavings).toLocaleString()}/mo (-2.00%)
              </span>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
              <span className="text-xs font-sans font-semibold text-indigo-400 block">
                Year 2 Payment ({buydown.year2Rate.toFixed(2)}%)
              </span>
              <div className="text-3xl font-bold text-white">
                ${Math.round(buydown.year2MonthlyPI).toLocaleString()}/mo
              </div>
              <span className="text-xs text-emerald-400 block">
                Saves ${Math.round(buydown.year2MonthlySavings).toLocaleString()}/mo (-1.00%)
              </span>
            </div>

            <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
              <span className="text-xs font-sans font-semibold text-slate-400 block">
                Years 3–30 Note Payment ({noteRate.toFixed(2)}%)
              </span>
              <div className="text-3xl font-bold text-white">
                ${Math.round(buydown.noteMonthlyPI).toLocaleString()}/mo
              </div>
              <span className="text-xs text-amber-300 block">
                Seller Credit Needed: ${Math.round(buydown.totalConcessionCost).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-white">2-1 Temporary Buydown vs. Permanent Points</h2>
              <p className="text-slate-300 leading-relaxed">
                Applying the same ${Math.round(buydown.totalConcessionCost).toLocaleString()} seller credit toward permanent discount points would reduce your 30-year rate to{' '}
                <strong className="text-white font-mono">
                  {buydown.permanentPointsRate.toFixed(2)}%
                </strong>{' '}
                (saving ${Math.round(buydown.permanentPointsMonthlySavings).toLocaleString()}/mo permanently), taking{' '}
                <strong className="text-cyan-300 font-mono">
                  {buydown.permanentBreakEvenMonths} months
                </strong>{' '}
                to break even.
              </p>
            </div>
            <div className="p-4 bg-slate-950/70 rounded-xl space-y-1.5 text-slate-300">
              <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                <Check className="w-4 h-4" />
                <span>Strategic Rule of Thumb</span>
              </div>
              <p className="leading-relaxed">
                If you expect to refinance within 3–4 years, the 2-1 temporary buydown keeps unused escrow funds refundable toward principal payoff—whereas permanent points are sunk on day one.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 4: Side-by-Side Payment Comparison */}
      {activeTab === 'side_by_side' && (
        <div className="space-y-5">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">
                  Side-by-Side Payment Comparison (${homePrice.toLocaleString()} Purchase Price)
                </h2>
                <p className="text-xs text-slate-400">
                  Compares Conventional, FHA, VA, and Seller-Funded 2-1 Buydown using {creditScore} FICO and live {noteRate.toFixed(2)}% base market rate.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 font-mono">
                  <tr>
                    <th className="py-3 px-4">Cost Component</th>
                    {sideBySideLoans.map((loan) => (
                      <th key={loan.id} className="py-3 px-4 text-right">
                        <span className="text-white font-sans font-bold block">{loan.label}</span>
                        <span className="text-cyan-400 text-[11px]">{loan.badge}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono tabular-nums">
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Effective Year 1 Rate</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-cyan-300 font-semibold">
                        {loan.effectiveYear1Rate.toFixed(2)}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Down Payment</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-slate-200">
                        ${Math.round(loan.downPaymentAmount).toLocaleString()} ({loan.downPaymentPct}%)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Upfront Financed Fee (UFMIP / VA Fee)</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-amber-300">
                        ${Math.round(loan.financedFee).toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Principal & Interest</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-white">
                        ${Math.round(loan.monthlyPI).toLocaleString()}/mo
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Monthly Mortgage Insurance (PMI / MIP)</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-amber-300">
                        ${Math.round(loan.monthlyMI).toLocaleString()}/mo
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Taxes, Insurance & HOA</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-slate-400">
                        ${Math.round(loan.monthlyTaxes + loan.monthlyInsurance + loan.monthlyHOA).toLocaleString()}/mo
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-slate-950/70">
                    <td className="py-3.5 px-4 font-sans font-bold text-white">Total Monthly Payment</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3.5 px-4 text-right font-bold text-base text-emerald-400">
                        ${Math.round(loan.totalMonthlyPayment).toLocaleString()}/mo
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-300">Est. Cash to Close (Down + ~2.5%)</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right text-white">
                        ${Math.round(loan.cashToClose).toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-sans text-slate-400">MI / Rate Rule</td>
                    {sideBySideLoans.map((loan) => (
                      <td key={loan.id} className="py-3 px-4 text-right font-sans text-[11px] text-slate-400">
                        {loan.miRule}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
