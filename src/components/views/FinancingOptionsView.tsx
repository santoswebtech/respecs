import React from 'react';
import { FinancingOptionsTab, LocationData } from '../../types';
import { FINANCING_PROGRAMS } from '../../data/financingPrograms';
import { Building, CheckCircle2, ChevronDown, HelpCircle, Sparkles } from 'lucide-react';

interface Props {
  activeTab: FinancingOptionsTab;
  onChangeTab: (tab: FinancingOptionsTab) => void;
  locations: LocationData[];
  currentLocation: LocationData;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  onOpenCalculator: (calcTab: 'mortgage_calc' | 'side_by_side') => void;
}

interface StructuredProgram {
  id: string;
  group: Exclude<FinancingOptionsTab, 'loan_programs'>;
  name: string;
  categoryLabel: string;
  howItWorks: string;
  whenNeeded: string;
  whatBenefit: string;
  creditMin: string;
  downPayment: string;
  dtiOrRule: string;
}

const STRUCTURED_PROGRAMS: StructuredProgram[] = [
  {
    id: 'std-conv',
    group: 'standard_programs',
    name: 'Conventional Conforming Loan (Fannie Mae / Freddie Mac)',
    categoryLabel: 'Standard Program',
    howItWorks:
      'Private mortgage backed by Fannie Mae or Freddie Mac guidelines. Requires no upfront mortgage insurance fee; if putting under 20% down, monthly PMI is added until you reach 78% LTV.',
    whenNeeded:
      'You have a 680+ credit score, stable W-2 or 2-year tax return income, and want the lowest long-term cost without permanent mortgage insurance.',
    whatBenefit:
      'PMI cancels automatically at 78% LTV (or 80% by request) without refinancing, and zero upfront insurance fee is added to your loan balance.',
    creditMin: '620+ (680+ optimal)',
    downPayment: '3% First-Time / 5% Standard',
    dtiOrRule: 'Up to 45%–50% DTI',
  },
  {
    id: 'std-fha',
    group: 'standard_programs',
    name: 'FHA Insured Loan',
    categoryLabel: 'Standard Program',
    howItWorks:
      'Federal Housing Administration insured loan charging a 1.75% upfront MIP (typically financed into the loan) plus 0.55% annual MIP paid monthly.',
    whenNeeded:
      'Your credit score is between 580–679, you have 3.5% down, or your total debt-to-income ratio exceeds conventional limits (up to ~56.9%).',
    whatBenefit:
      'More forgiving credit and DTI approval thresholds plus competitive base interest rates for borrowers rebuilding credit.',
    creditMin: '580+ (3.5% down)',
    downPayment: '3.5% Minimum',
    dtiOrRule: 'Up to 56.9% DTI',
  },
  {
    id: 'std-va',
    group: 'standard_programs',
    name: 'VA Home Loan (Active Duty, Veterans & Surviving Spouses)',
    categoryLabel: 'Standard Program',
    howItWorks:
      'Guaranteed by the Department of Veterans Affairs. Allows 100% financing with a one-time VA funding fee (waived for disabled veterans) and zero monthly mortgage insurance.',
    whenNeeded:
      'You are an eligible active-duty service member, veteran, Reservist/National Guard member, or surviving spouse with a Certificate of Eligibility (COE).',
    whatBenefit:
      'True 0% down payment, no monthly PMI ever, and typically 0.25%–0.40% lower note rates than comparable conventional loans.',
    creditMin: '580–620+ lender overlay',
    downPayment: '0% Down Payment',
    dtiOrRule: 'Residual Income + ~50%+ DTI',
  },
  {
    id: 'nat-homeready',
    group: 'national_dpa',
    name: 'HomeReady & Home Possible (3% Down + Lender Credits)',
    categoryLabel: 'National DPA / Affordable',
    howItWorks:
      'Fannie Mae HomeReady and Freddie Mac Home Possible offer 97% LTV financing with discounted PMI rates and $2,500–$5,000 targeted closing/down payment grants for qualifying tracts or <=80% AMI households.',
    whenNeeded:
      'Your household income is at or below 80% of Area Median Income (AMI) and you want low down payment with cancelable PMI.',
    whatBenefit:
      'Combines reduced mortgage insurance rates with non-repayable grant credits and flexible boarder/accessory income rules.',
    creditMin: '620+ FICO',
    downPayment: '3% Down (can use gifts/grants)',
    dtiOrRule: '≤ 80% Area Median Income',
  },
  {
    id: 'nat-chenoa',
    group: 'national_dpa',
    name: 'Chenoa Fund National DPA (3.5% or 5% Second Mortgage)',
    categoryLabel: 'National DPA',
    howItWorks:
      'Pairs with an FHA first mortgage to provide 3.5% or 5% down payment assistance via either a forgivable second lien (after 36 on-time payments) or a 10-year repayable second.',
    whenNeeded:
      'You qualify for FHA monthly payments but lack cash reserves for the 3.5% down payment and aren’t bound by local city-specific waiting lists.',
    whatBenefit:
      'Nationwide availability (excluding NY) with zero first-time homebuyer restriction and path to full forgiveness after 3 years.',
    creditMin: '600+ FICO',
    downPayment: 'Covers full 3.5% FHA down',
    dtiOrRule: 'Forgivable at 36 timely payments',
  },
  {
    id: 'spec-jumbo',
    group: 'specialty',
    name: 'Jumbo Prime Mortgage (Above Conforming Limits)',
    categoryLabel: 'Specialty Program',
    howItWorks:
      'Private bank or portfolio financing for loan amounts exceeding local FHFA conforming loan limits ($806,500+ in standard counties, higher in high-cost metros).',
    whenNeeded:
      'Purchasing higher-priced properties where putting 20% down still leaves a loan balance above the county conforming cap.',
    whatBenefit:
      'Competitive fixed or hybrid ARM rates for high-balance loans without splitting into an expensive second mortgage.',
    creditMin: '700–720+ FICO',
    downPayment: '10%–20% Down',
    dtiOrRule: 'Max 43%–45% DTI + Reserves',
  },
];

const NATIONAL_QUICK_PROGRAMS = [
  {
    name: 'Fannie Mae HomeReady / Freddie Mac Home Possible',
    assistance: '3% Down + up to $2,500–$5,000 VLIP/Grant',
    howItWorks: 'Lowers PMI pricing and permits gifts or agency seconds for buyers <= 80% AMI.',
    whenNeeded: 'First-time or repeat buyers earning <= 80% Area Median Income with 620+ credit.',
    whatBenefit: 'Significantly cheaper monthly PMI than standard 3% down conventional loans.',
  },
  {
    name: 'Chenoa Fund Down Payment Assistance',
    assistance: '3.5% or 5% FHA Down Payment Assistance',
    howItWorks: 'Issues a subordinate lien alongside an FHA first mortgage; forgivable option clears after 36 on-time payments.',
    whenNeeded: 'Buyers who have steady income for the payment but need closing/down payment capital.',
    whatBenefit: 'Open nationwide across most states without strict first-time buyer caps.',
  },
  {
    name: 'USDA Rural Development Guaranteed Loan',
    assistance: '0% Down (100% Financing)',
    howItWorks: 'Government-backed 30-year fixed loan for properties located inside USDA-designated eligible suburban/rural maps.',
    whenNeeded: 'Outer-ring suburban or rural buyers within county household income limits.',
    whatBenefit: 'Zero down payment and lower annual guarantee fee (0.35%) than FHA (0.55%).',
  },
];

const TABS: Array<{ id: FinancingOptionsTab; label: string }> = [
  { id: 'loan_programs', label: 'Loan Programs' },
  { id: 'standard_programs', label: 'Standard Programs' },
  { id: 'specialty', label: 'Specialty' },
  { id: 'local_dpa', label: 'Local DPA' },
  { id: 'national_dpa', label: 'National DPA' },
  { id: 'non_qm', label: 'Non-QM' },
];

export const FinancingOptionsView: React.FC<Props> = ({
  activeTab,
  onChangeTab,
  locations,
  currentLocation,
  selectedLocationId,
  onSelectLocation,
  onOpenCalculator,
}) => {
  const nonQmAndSpecialty = FINANCING_PROGRAMS.filter((p) =>
    activeTab === 'non_qm'
      ? p.category === 'Non-QM' || p.category === 'Investor'
      : activeTab === 'specialty'
      ? p.category === 'Specialty'
      : true
  );

  const visibleStructured = STRUCTURED_PROGRAMS.filter((p) => {
    if (activeTab === 'loan_programs') return true;
    return p.group === activeTab;
  });

  const showLocalDpa = activeTab === 'loan_programs' || activeTab === 'local_dpa';
  const showNationalDpa = activeTab === 'loan_programs' || activeTab === 'national_dpa';
  const showNonQmList =
    activeTab === 'loan_programs' || activeTab === 'non_qm' || activeTab === 'specialty';

  return (
    <div className="space-y-6">
      {/* Header & Submenu Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs font-semibold text-cyan-400">Financing Options</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Loan Programs, DPA Grants & Non-QM Guidelines
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Every program breaks down how it works, when you would need it, and what financial benefit it delivers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select
              aria-label="Select metro for local DPA"
              value={selectedLocationId}
              onChange={(e) => onSelectLocation(e.target.value)}
              className="appearance-none bg-slate-900 border border-slate-700 hover:border-cyan-500 rounded-xl px-3.5 py-2 pr-8 text-xs font-semibold text-white cursor-pointer"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id} className="bg-slate-900">
                  {loc.name}, {loc.state}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={() => onOpenCalculator('side_by_side')}
            className="px-3.5 py-2 text-xs font-semibold bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Compare Payments Side-by-Side
          </button>
        </div>
      </div>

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

      {/* Standard / Specialty / National Structured Breakdown Cards */}
      {visibleStructured.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-slate-200">
            {activeTab === 'standard_programs'
              ? 'Standard Residential Mortgage Programs'
              : activeTab === 'specialty'
              ? 'Specialty High-Balance & Portfolio Programs'
              : activeTab === 'national_dpa'
              ? 'National Assistance & Low-Down Programs'
              : 'Core Residential Loan Programs'}
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {visibleStructured.map((prog) => (
              <div
                key={prog.id}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] font-semibold text-cyan-400 block mb-0.5">
                      {prog.categoryLabel}
                    </span>
                    <h3 className="text-base font-bold text-white leading-snug">{prog.name}</h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <strong className="text-slate-200 block">How it works</strong>
                      <p className="text-slate-400 leading-relaxed">{prog.howItWorks}</p>
                    </div>
                    <div>
                      <strong className="text-slate-200 block">When would you need it</strong>
                      <p className="text-slate-400 leading-relaxed">{prog.whenNeeded}</p>
                    </div>
                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                      <strong className="text-emerald-300 block mb-0.5">What benefit it delivers</strong>
                      <p className="text-slate-300 leading-relaxed">{prog.whatBenefit}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-mono">
                  <div>
                    <span className="text-slate-500 block">Credit</span>
                    <span className="text-white">{prog.creditMin}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Down</span>
                    <span className="text-cyan-300">{prog.downPayment}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Rule</span>
                    <span className="text-slate-300">{prog.dtiOrRule}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Local DPA Section (Dynamically synced to selected Metro Market!) */}
      {showLocalDpa && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-400" />
                <span>
                  Local DPA Grants & Silent Seconds · {currentLocation.name}, {currentLocation.state}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                City, county, and state housing finance agency programs specific to your chosen market.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentLocation.localDpaPrograms.map((dpa, idx) => (
              <div
                key={idx}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-xs font-semibold text-emerald-400 block">
                      {dpa.agency} · {dpa.type}
                    </span>
                    <h3 className="text-base font-bold text-white">{dpa.name}</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-300 shrink-0">
                    {dpa.maxAssistance}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <strong className="text-slate-200 block">How it works</strong>
                    <p className="text-slate-400">
                      Provides {dpa.maxAssistance} structured as a {dpa.type.toLowerCase()} paired with an FHA or Conventional first mortgage.
                    </p>
                  </div>
                  <div>
                    <strong className="text-slate-200 block">When would you need it</strong>
                    <p className="text-slate-400">
                      {dpa.qualification} (Income cap: {dpa.incomeLimit}).
                    </p>
                  </div>
                  <div>
                    <strong className="text-emerald-300 block">What benefit it delivers</strong>
                    <p className="text-slate-300">
                      Dramatically lowers upfront cash-to-close in {currentLocation.name} without draining emergency reserves.
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* National DPA Table */}
      {showNationalDpa && (
        <section className="space-y-4">
          <h2 className="text-base font-bold text-white">National Down Payment Assistance Programs</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {NATIONAL_QUICK_PROGRAMS.map((item, idx) => (
              <div
                key={idx}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3 text-xs"
              >
                <div>
                  <span className="text-cyan-400 font-mono font-semibold block">
                    {item.assistance}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-0.5">{item.name}</h3>
                </div>
                <div>
                  <strong className="text-slate-200 block">How it works</strong>
                  <p className="text-slate-400 leading-relaxed">{item.howItWorks}</p>
                </div>
                <div>
                  <strong className="text-slate-200 block">When needed</strong>
                  <p className="text-slate-400 leading-relaxed">{item.whenNeeded}</p>
                </div>
                <div>
                  <strong className="text-emerald-300 block">Benefit</strong>
                  <p className="text-slate-300 leading-relaxed">{item.whatBenefit}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Non-QM & Specialty Deep-Dive Roster */}
      {showNonQmList && (
        <section className="space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>
              {activeTab === 'non_qm'
                ? 'Non-QM & Investor Programs (No Traditional W-2 Needed)'
                : 'Specialty, Non-QM & Condo Warrantability Programs'}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nonQmAndSpecialty.map((prog) => (
              <div
                key={prog.id}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3 text-xs"
              >
                <div className="border-b border-slate-800 pb-3">
                  <span className="text-[11px] font-semibold text-amber-400 block">
                    {prog.category}
                  </span>
                  <h3 className="text-base font-bold text-white">{prog.name}</h3>
                  <p className="text-slate-400 mt-0.5">{prog.tagline}</p>
                </div>

                <div>
                  <strong className="text-slate-200 block">How it works</strong>
                  <p className="text-slate-400 leading-relaxed">{prog.keyFeatures[0]}</p>
                </div>
                <div>
                  <strong className="text-slate-200 block">When would you need it</strong>
                  <p className="text-slate-400 leading-relaxed">{prog.idealFor}</p>
                </div>
                <div>
                  <strong className="text-emerald-300 block">What benefit it delivers</strong>
                  <ul className="space-y-1 text-slate-300 mt-1">
                    {prog.pros.map((pro, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {prog.investorChecklist && (
                  <div className="p-3 bg-slate-950/70 rounded-xl space-y-1">
                    <strong className="text-cyan-300 flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Warrantability Checklist</span>
                    </strong>
                    {prog.investorChecklist.slice(0, 4).map((c, i) => (
                      <div key={i} className="text-[11px] text-slate-400">
                        • {c}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Credit</span>
                    <span className="text-white">{prog.creditRequirement}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Min Down</span>
                    <span className="text-cyan-300">{prog.downPaymentMin}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
