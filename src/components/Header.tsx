import React, { useState } from 'react';
import { ChevronDown, Menu, UserRound, X } from 'lucide-react';
import { DepthLevel, LocationData, PrimaryNavSection } from '../types';

export interface NavSelection {
  section: PrimaryNavSection;
  subTab?: string;
}

interface HeaderProps {
  activeSection: PrimaryNavSection;
  activeSubTab: string;
  depth: DepthLevel;
  onNavigate: (selection: NavSelection) => void;
  onDepthChange: (depth: DepthLevel) => void;
  onSelectLocation: (id: string) => void;
  selectedLocationId: string;
  locations: LocationData[];
  accountLabel: string;
  onOpenAccount: () => void;
}

const NAV_ITEMS: Array<{ id: PrimaryNavSection; label: string; subTab?: string }> = [
  { id: 'home', label: "Today's Rate" },
  { id: 'market_low_down', label: "Why'd It Move?", subTab: 'capital_markets' },
  { id: 'housing_inventory', label: 'My Market', subTab: 'supply' },
  { id: 'financing_options', label: 'Loan Options', subTab: 'loan_programs' },
  { id: 'calculators', label: 'What Can They Afford?', subTab: 'side_by_side' },
  { id: 'learn', label: 'Word Bank', subTab: 'definitions' },
];

const DEPTH_OPTIONS: Array<{ id: DepthLevel; label: string; nickname: string }> = [
  { id: 'short', label: 'Short & Sweet', nickname: "Just the Facts, Ma'am" },
  { id: 'more', label: 'Tell Me More', nickname: 'The Why Behind It' },
  { id: 'dirty', label: "Let's Do This", nickname: 'The Dirty Details' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  depth,
  onNavigate,
  onDepthChange,
  onSelectLocation,
  selectedLocationId,
  locations,
  accountLabel,
  onOpenAccount,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [depthNotice, setDepthNotice] = useState('');

  const changeDepth = (nextDepth: DepthLevel) => {
    if (nextDepth === depth) return;
    onDepthChange(nextDepth);
    setDepthNotice(nextDepth === 'dirty' ? '+9 more things' : nextDepth === 'more' ? '+3 more things' : '');
    window.setTimeout(() => setDepthNotice(''), 2200);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9E5DF] bg-[#FFFCF7]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex h-[72px] items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate({ section: 'home' })}
            className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight text-[#1E293B]"
            aria-label="PlotPulse home"
          >
            <img src="/assets/plotpulse-mark.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0" />
            <span>
              Plot<span className="text-[#0F766E]">Pulse</span>
            </span>
          </button>

          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate({ section: item.id, subTab: item.subTab })}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[12px] font-bold transition-colors ${
                    active ? 'bg-[#0F766E] text-white' : 'text-[#475569] hover:bg-[#EDF6F2] hover:text-[#0F766E]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="relative hidden shrink-0 items-center md:flex">
            <select
              value={selectedLocationId}
              onChange={(event) => onSelectLocation(event.target.value)}
              aria-label="Select market"
              className="max-w-40 appearance-none rounded-lg border border-[#D9E5DF] bg-white py-2 pl-3 pr-8 text-xs font-bold text-[#1E293B]"
            >
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B]" />
          </div>

          <button
            type="button"
            onClick={onOpenAccount}
            className="ml-auto flex shrink-0 items-center gap-1.5 rounded-lg border border-[#CBD5D1] px-2.5 py-2 text-xs font-bold text-[#334155] transition-colors hover:bg-[#EDF6F2] sm:px-3"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            <span className="max-w-24 truncate sm:max-w-36">{accountLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-lg border border-[#D9E5DF] p-2 lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className="relative flex items-center justify-center border-t border-[#EDF1ED] py-2">
          <div className="flex rounded-xl border border-[#CFE3DC] bg-white p-1" role="group" aria-label="Detail level">
            {DEPTH_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={depth === option.id}
                onClick={() => changeDepth(option.id)}
                title={option.nickname}
                className={`rounded-lg px-3 py-1.5 text-center transition-colors sm:px-4 ${
                  depth === option.id ? 'bg-[#0F766E] text-white' : 'text-[#64748B] hover:bg-[#EDF6F2]'
                }`}
              >
                <span className="block text-[11px] font-extrabold sm:text-xs">{option.label}</span>
                <span className="hidden text-[9px] opacity-75 sm:block">{option.nickname}</span>
              </button>
            ))}
          </div>
          {depthNotice && (
            <span className="absolute right-0 rounded-full bg-[#FFF1D6] px-2.5 py-1 text-[10px] font-bold text-[#A84F16]">
              {depthNotice}
            </span>
          )}
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-[#D9E5DF] bg-white px-4 py-3 lg:hidden" aria-label="Mobile navigation">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate({ section: item.id, subTab: item.subTab });
                  setMobileOpen(false);
                }}
                className={`rounded-lg px-3 py-3 text-left text-xs font-bold ${
                  activeSection === item.id ? 'bg-[#0F766E] text-white' : 'bg-[#F7FAF8] text-[#475569]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};
