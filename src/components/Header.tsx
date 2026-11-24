import React, { useEffect, useRef, useState } from 'react';
import {
  CalculatorsTab,
  FinancingOptionsTab,
  HousingInventoryTab,
  LearnTab,
  MarketLowDownTab,
  PrimaryNavSection,
} from '../types';
import { ChevronDown, Menu, X } from 'lucide-react';

export interface NavSelection {
  section: PrimaryNavSection;
  subTab?: string;
}

interface NavDropdownItem {
  label: string;
  description?: string;
  subTab: string;
}

interface NavMenuConfig {
  id: PrimaryNavSection;
  label: string;
  defaultSubTab?: string;
  items?: NavDropdownItem[];
  footerNote?: string;
}

const NAV_MENUS: NavMenuConfig[] = [
  {
    id: 'home',
    label: 'Home',
  },
  {
    id: 'market_low_down',
    label: 'Market Low Down',
    defaultSubTab: 'capital_markets' satisfies MarketLowDownTab,
    items: [
      { label: 'Capital Markets', description: '30Y & 15Y rates and Treasury spreads', subTab: 'capital_markets' },
      { label: 'Bonds', description: '10Y/30Y Treasury yield curve & MBB ETF', subTab: 'bonds' },
      { label: 'Monetary', description: 'Core CPI, unemployment, GDP & Fed funds', subTab: 'monetary' },
      { label: 'Fed Calendar', description: 'FOMC schedule & rate cut probabilities', subTab: 'fed_calendar' },
    ],
  },
  {
    id: 'housing_inventory',
    label: 'Housing Inventory',
    defaultSubTab: 'supply' satisfies HousingInventoryTab,
    items: [
      { label: 'Supply', description: 'Active listings & absorption rate', subTab: 'supply' },
      { label: 'Value', description: 'Median listing price & $/sqft trends', subTab: 'value' },
      { label: 'Velocity', description: 'Days on market & price reduction share', subTab: 'velocity' },
      { label: 'Based on Local Market', description: 'Metro comparisons & submarket heat map', subTab: 'local_market' },
    ],
  },
  {
    id: 'financing_options',
    label: 'Financing Options',
    defaultSubTab: 'loan_programs' satisfies FinancingOptionsTab,
    items: [
      { label: 'Loan Programs', description: 'Complete guide to residential programs', subTab: 'loan_programs' },
      { label: 'Standard Programs', description: 'Conventional, FHA & VA structures', subTab: 'standard_programs' },
      { label: 'Specialty', description: 'Condo warrantability & ITIN options', subTab: 'specialty' },
      { label: 'Local DPA', description: 'City, county & state assistance grants', subTab: 'local_dpa' },
      { label: 'National DPA', description: 'HomeReady, Home Possible & Chenoa', subTab: 'national_dpa' },
      { label: 'Non-QM', description: '12-Mo Bank Statement & DSCR Investor', subTab: 'non_qm' },
    ],
    footerNote: 'Includes How it works · When you need it · Benefit',
  },
  {
    id: 'calculators',
    label: 'Calculators',
    defaultSubTab: 'rent_vs_own' satisfies CalculatorsTab,
    items: [
      { label: 'Rent vs Own', description: '1, 5 & 10-year equity wealth model', subTab: 'rent_vs_own' },
      { label: 'Mortgage Calc (Conv, FHA, VA)', description: 'Full PITI + MIP/PMI/Funding fee', subTab: 'mortgage_calc' },
      { label: 'Rate Buydown', description: '2-1 temporary vs permanent points', subTab: 'rate_buydown' },
      { label: 'Side-by-Side Payment Comparison', description: 'Compare all loan options in one table', subTab: 'side_by_side' },
    ],
  },
  {
    id: 'learn',
    label: 'Learn',
    defaultSubTab: 'definitions' satisfies LearnTab,
    items: [
      { label: 'Definitions', description: 'DTI, LTV, MIP, PMI, DSCR & glossary', subTab: 'definitions' },
      { label: 'Market / Loan Edu', description: 'How MBS & Treasury yields move rates', subTab: 'market_loan_edu' },
      { label: 'Product Edu', description: 'Loan guidelines & MI cancellation rules', subTab: 'product_edu' },
      { label: 'Home Buying Process', description: 'Step-by-step milestone roadmap', subTab: 'home_buying_process' },
      { label: 'Articles', description: 'Deep-dive guides & strategy briefs', subTab: 'articles' },
    ],
  },
];

interface HeaderProps {
  activeSection: PrimaryNavSection;
  activeSubTab: string;
  onNavigate: (selection: NavSelection) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  activeSubTab,
  onNavigate,
}) => {
  const [openDropdown, setOpenDropdown] = useState<PrimaryNavSection | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSelect = (section: PrimaryNavSection, subTab?: string) => {
    onNavigate({ section, subTab });
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-6 h-16">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-400 transition-colors"
        >
          RealtySpecs
        </a>

        {/* Zone 2: 6 Wireframe Navigation Menus with Dropdown Submenus */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 text-[13px] font-medium text-slate-300"
        >
          {NAV_MENUS.map((menu) => {
            const isActive = activeSection === menu.id;
            const hasItems = Boolean(menu.items && menu.items.length > 0);
            const isOpen = openDropdown === menu.id;

            return (
              <div
                key={menu.id}
                className="relative"
                onMouseEnter={() => {
                  if (hasItems) setOpenDropdown(menu.id);
                }}
                onMouseLeave={() => {
                  if (hasItems) setOpenDropdown((prev) => (prev === menu.id ? null : prev));
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!hasItems) {
                      handleSelect(menu.id);
                    } else if (isOpen) {
                      handleSelect(menu.id, menu.defaultSubTab);
                    } else {
                      setOpenDropdown(menu.id);
                    }
                  }}
                  aria-expanded={hasItems ? isOpen : undefined}
                  aria-haspopup={hasItems ? 'menu' : undefined}
                  className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-cyan-400 font-semibold bg-slate-900'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900/70'
                  }`}
                >
                  <span>{menu.label}</span>
                  {hasItems && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-cyan-400' : ''
                      }`}
                    />
                  )}
                </button>

                {/* Dropdown Panel */}
                {hasItems && isOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full pt-1.5 z-50 min-w-[270px]"
                  >
                    <div className="bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-2 space-y-0.5">
                      {menu.items!.map((item) => {
                        const isSubActive = isActive && activeSubTab === item.subTab;
                        return (
                          <button
                            key={item.subTab}
                            role="menuitem"
                            type="button"
                            onClick={() => handleSelect(menu.id, item.subTab)}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex flex-col gap-0.5 cursor-pointer ${
                              isSubActive
                                ? 'bg-cyan-500/15 text-cyan-300'
                                : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                            }`}
                          >
                            <span className="text-xs font-semibold">{item.label}</span>
                            {item.description && (
                              <span className="text-[11px] text-slate-400 leading-snug">
                                {item.description}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      {menu.footerNote && (
                        <div className="mt-1 pt-1.5 px-3 pb-1 border-t border-slate-800 text-[10px] text-slate-400">
                          {menu.footerNote}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('calculators', 'side_by_side')}
            className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compare Payments
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950 max-h-[75vh] overflow-y-auto px-4 py-4 space-y-4">
          {NAV_MENUS.map((menu) => (
            <div key={menu.id} className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleSelect(menu.id, menu.defaultSubTab)}
                className={`w-full text-left text-sm font-bold py-1 ${
                  activeSection === menu.id ? 'text-cyan-400' : 'text-white'
                }`}
              >
                {menu.label}
              </button>
              {menu.items && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-3 border-l border-slate-800">
                  {menu.items.map((item) => (
                    <button
                      key={item.subTab}
                      type="button"
                      onClick={() => handleSelect(menu.id, item.subTab)}
                      className={`text-left text-xs px-2.5 py-2 rounded-lg ${
                        activeSection === menu.id && activeSubTab === item.subTab
                          ? 'bg-cyan-500/15 text-cyan-300 font-semibold'
                          : 'text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </header>
  );
};
