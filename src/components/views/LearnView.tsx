import React, { useState } from 'react';
import { GLOSSARY_TERMS } from '../../data/glossaryData';
import { LearnTab } from '../../types';
import { BookOpen, CheckCircle2, FileText, Layers, Search, ShieldCheck } from 'lucide-react';

interface Props {
  activeTab: LearnTab;
  onChangeTab: (tab: LearnTab) => void;
}

const TABS: Array<{ id: LearnTab; label: string }> = [
  { id: 'definitions', label: 'Definitions' },
  { id: 'market_loan_edu', label: 'Market / Loan Edu' },
  { id: 'product_edu', label: 'Product Edu' },
  { id: 'home_buying_process', label: 'Home Buying Process' },
  { id: 'articles', label: 'Articles' },
];

const HOME_BUYING_STEPS = [
  {
    step: '01',
    title: 'Credit, Cash & Budget Audit',
    detail:
      'Review FICO tiers (620 vs 680 vs 740+), gather 2 months of bank statements, and target total monthly PITI comfortably within your household budget.',
  },
  {
    step: '02',
    title: 'Fully Underwritten Pre-Approval',
    detail:
      'Submit W-2s, paystubs, tax returns (or 12-month bank statements for Non-QM), and compare Conventional, FHA, VA, and local DPA estimates before touring.',
  },
  {
    step: '03',
    title: 'Market Tour & Offer Strategy',
    detail:
      'Use local Months of Supply, Days on Market, and Price Cut percentages to negotiate closing cost credits or a seller-funded 2-1 rate buydown.',
  },
  {
    step: '04',
    title: 'Inspection, Appraisal & Rate Lock',
    detail:
      'Monitor 10-Year Treasury and MBB ETF bond direction; lock your rate once under contract to protect against CPI or FOMC volatility.',
  },
  {
    step: '05',
    title: 'Final Underwriting & Closing Disclosure',
    detail:
      'Satisfy final underwriter conditions (VOE, homeowners insurance binder, condo questionnaire if applicable) and sign your Closing Disclosure at least 3 business days prior.',
  },
  {
    step: '06',
    title: 'Closing Table & Keys',
    detail:
      'Wire verified cash-to-close to escrow, complete final deed signing, and begin building principal curtailment & long-term equity.',
  },
];

const ARTICLES = [
  {
    title: 'Why Mortgage Rates Follow the 10-Year Treasury & MBS—Not the Fed Funds Rate',
    category: 'Capital Markets',
    readTime: '4 min read',
    summary:
      'The Federal Reserve controls overnight bank lending rates, while 30-year fixed mortgages are packaged into Mortgage-Backed Securities (MBS) that compete directly with 10-Year U.S. Treasuries.',
    takeaway:
      'Watch MBB ETF bond prices and 10Y Treasury yields for intraday rate direction; Fed rate cuts are often priced into bond markets weeks before the FOMC meeting.',
  },
  {
    title: '2-1 Rate Buydowns vs. Price Reductions: The Seller Concession Math',
    category: 'Negotiation Strategy',
    readTime: '5 min read',
    summary:
      'In balanced or buyer-leaning markets, asking a seller for a $10,000 price cut saves roughly ~$65/mo on a mortgage—whereas using that same $10,000 to fund a 2-1 buydown drops Year 1 payments by ~$450–$550/mo.',
    takeaway:
      'Always compare dollar-for-dollar monthly relief in the Rate Buydown calculator before submitting an offer.',
  },
  {
    title: 'How to Choose Between Conventional PMI and FHA MIP',
    category: 'Loan Products',
    readTime: '4 min read',
    summary:
      'Conventional PMI scales with credit score and disappears automatically at 78% LTV. FHA charges 1.75% upfront MIP plus lifetime monthly MIP when putting under 10% down, but approves lower credit tiers and higher DTIs.',
    takeaway:
      'Borrowers above 680–700 FICO typically save thousands over 10 years with Conventional financing.',
  },
];

export const LearnView: React.FC<Props> = ({ activeTab, onChangeTab }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [glossaryCat, setGlossaryCat] = useState<string>('All');

  const filteredTerms = GLOSSARY_TERMS.filter((t) => {
    const matchesCat = glossaryCat === 'All' || t.category === glossaryCat;
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.term.toLowerCase().includes(q) ||
      t.fullName.toLowerCase().includes(q) ||
      t.definition.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs font-semibold text-cyan-400">Learn</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Mortgage, Market & Homebuying Education Center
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

      {/* Submenu 1: Definitions */}
      {activeTab === 'definitions' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search DTI, LTV, MIP, DSCR, MBS..."
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['All', 'Lending Rules', 'Loan Products', 'Markets & Bonds', 'Calculations'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGlossaryCat(cat)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      glossaryCat === cat
                        ? 'bg-cyan-400 border-cyan-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTerms.map((item) => (
              <div
                key={item.term}
                className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2.5 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <span className="font-mono font-bold text-base text-cyan-400">
                      {item.term}
                    </span>
                    <span className="text-slate-400 ml-2 font-medium">{item.fullName}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">{item.category}</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{item.definition}</p>
                <div className="p-3 bg-slate-950/70 rounded-xl space-y-1">
                  <strong className="text-slate-300 block">Example:</strong>
                  <p className="text-slate-400 leading-relaxed">{item.example}</p>
                </div>
                {item.keyFormula && (
                  <div className="text-[11px] font-mono text-emerald-300 pt-1">
                    {item.keyFormula}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submenu 2: Market / Loan Edu */}
      {activeTab === 'market_loan_edu' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>How MBS Bonds & 10Y Treasury Drive Rate Sheets</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Every morning, mortgage lenders price 30-year fixed loans by looking at Agency MBS bond pricing (tracked via MBB / UMBS coupons) and the 10-Year U.S. Treasury yield. Because the average U.S. mortgage is paid off or refinanced within 7–10 years, lenders benchmark 30-year loans against 10-year sovereign debt plus a risk spread.
            </p>
            <div className="p-3 bg-slate-950/70 rounded-xl space-y-1 text-slate-300">
              <div>• Bond Prices UP → Bond Yields DOWN → Mortgage Rates DOWN</div>
              <div>• Bond Prices DOWN → Bond Yields UP → Mortgage Rates UP</div>
              <div>• Primary Spread = 30Y Mortgage Rate − 10Y Treasury Yield</div>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <BookOpen className="w-4 h-4" />
              <span>Why Fed Funds Cuts Don’t Always Drop Mortgage Rates Overnight</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              The Federal Reserve sets the overnight bank-to-bank rate (affecting HELOCs, credit cards, and auto loans). Long-term bond investors price in expected Fed moves weeks or months ahead of FOMC meetings based on Core CPI inflation, payrolls, and GDP releases.
            </p>
            <div className="p-3 bg-slate-950/70 rounded-xl space-y-1 text-slate-300">
              <div>• Cool Core CPI / Rising Unemployment → Bonds rally & rates ease</div>
              <div>• Sticky Inflation / Strong Payrolls → Yields climb & lock risk rises</div>
            </div>
          </div>
        </div>
      )}

      {/* Submenu 3: Product Edu */}
      {activeTab === 'product_edu' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Conventional 78% LTV PMI Rule</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Under the Homeowners Protection Act, Conventional PMI automatically terminates once your loan balance is scheduled to reach 78% of the original purchase price, and you can request early cancellation at 80%.
            </p>
          </div>
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-400">
              <ShieldCheck className="w-4 h-4" />
              <span>FHA Upfront & Lifetime MIP</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              FHA charges 1.75% upfront MIP (rolled into the loan) plus 0.55% annual MIP. If your down payment is under 10%, monthly MIP stays for the full 30-year term unless you refinance into Conventional later.
            </p>
          </div>
          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Non-QM Cash Flow Underwriting</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Self-employed borrowers who write off expenses on tax returns can qualify using 12–24 months of business bank deposits, while real estate investors qualify on property rent alone (DSCR ≥ 1.00x–1.20x).
            </p>
          </div>
        </div>
      )}

      {/* Submenu 4: Home Buying Process */}
      {activeTab === 'home_buying_process' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {HOME_BUYING_STEPS.map((item) => (
            <div
              key={item.step}
              className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-cyan-400">
                  Step {item.step}
                </span>
                <CheckCircle2 className="w-4 h-4 text-slate-600" />
              </div>
              <h3 className="text-sm font-bold text-white">{item.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      )}

      {/* Submenu 5: Articles */}
      {activeTab === 'articles' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ARTICLES.map((art, idx) => (
            <article
              key={idx}
              className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl flex flex-col justify-between gap-4 text-xs"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{art.category}</span>
                  <span>·</span>
                  <span>{art.readTime}</span>
                </div>
                <h3 className="text-base font-bold text-white leading-snug">{art.title}</h3>
                <p className="text-slate-300 leading-relaxed">{art.summary}</p>
              </div>

              <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl text-slate-300">
                <strong className="text-cyan-300 block mb-0.5">Key Takeaway</strong>
                {art.takeaway}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
