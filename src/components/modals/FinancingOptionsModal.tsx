import React, { useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { FINANCING_PROGRAMS } from '../../data/financingPrograms';
import { LocationData, FinancingProgram } from '../../types';
import { ShieldCheck, Check, Sparkles, Building2, HelpCircle, FileText, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  location: LocationData;
}

export const FinancingOptionsModal: React.FC<Props> = ({ isOpen, onClose, location }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeProgramId, setActiveProgramId] = useState<string>('itin-loans');

  const categories = ['All', 'Non-QM', 'Specialty', 'Investor', 'Affordable Housing', 'Government'];

  const filteredPrograms =
    selectedCategory === 'All'
      ? FINANCING_PROGRAMS
      : FINANCING_PROGRAMS.filter((p) => p.category === selectedCategory);

  const activeProgram =
    FINANCING_PROGRAMS.find((p) => p.id === activeProgramId) || FINANCING_PROGRAMS[0];

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Alternative Financing & Lending Directory"
      title="Financing Options Buyers May Not Know Exist"
      subtitle="Detailed guidelines for ITIN loans, 12-month bank statement programs, DSCR investor financing, Down Payment Assistance (DPA), and condo warrantability."
      maxWidth="max-w-5xl"
    >
      {/* Category Filter Pills (Functional Buttons) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-xl">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              selectedCategory === cat
                ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Split: Program Selector list on left, Rich Deep Dive on right */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Left Column: List of Programs */}
        <div className="md:col-span-5 space-y-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
            Available Specialized Programs
          </span>
          <div className="space-y-2">
            {filteredPrograms.map((prog) => {
              const isSelected = prog.id === activeProgram.id;
              return (
                <button
                  key={prog.id}
                  onClick={() => setActiveProgramId(prog.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-cyan-950/30 border-cyan-500/50 shadow-sm'
                      : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{prog.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {prog.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {prog.tagline}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Local DPA Callout for this location */}
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl mt-4 space-y-2">
            <span className="text-xs font-semibold text-amber-400 block flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Local DPA Programs in {location.name}
            </span>
            <div className="space-y-2">
              {location.localDpaPrograms.map((dpa, idx) => (
                <div key={idx} className="p-2.5 bg-slate-950/80 rounded-lg text-xs space-y-0.5">
                  <div className="font-semibold text-white">{dpa.name}</div>
                  <div className="text-cyan-400 text-[11px] font-mono">{dpa.maxAssistance}</div>
                  <div className="text-slate-400 text-[11px]">{dpa.qualification}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Program Profile */}
        <div className="md:col-span-7 p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold uppercase tracking-wider mb-1">
              <span>{activeProgram.category}</span>
              <span>·</span>
              <span>Lending Guidelines</span>
            </div>
            <h3 className="text-xl font-bold text-white">{activeProgram.name}</h3>
            <p className="text-xs text-slate-300 mt-1">{activeProgram.tagline}</p>
          </div>

          {/* Who it is Ideal For */}
          <div className="p-3 bg-slate-900/80 border border-slate-800/80 rounded-lg text-xs">
            <strong className="text-slate-200 block mb-1">Ideal Borrower Profile:</strong>
            <p className="text-slate-400 leading-relaxed">{activeProgram.idealFor}</p>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-900/60 rounded-lg">
              <span className="text-slate-400 block mb-0.5">Credit Score Required</span>
              <span className="font-mono font-semibold text-white">{activeProgram.creditRequirement}</span>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-lg">
              <span className="text-slate-400 block mb-0.5">Minimum Down Payment</span>
              <span className="font-mono font-semibold text-cyan-300">{activeProgram.downPaymentMin}</span>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-lg">
              <span className="text-slate-400 block mb-0.5">DTI Guidelines</span>
              <span className="font-mono font-semibold text-white">{activeProgram.dtLimits}</span>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-lg">
              <span className="text-slate-400 block mb-0.5">Income Verification</span>
              <span className="font-mono text-slate-300">{activeProgram.incomeVerification}</span>
            </div>
          </div>

          {/* Key Program Rules */}
          <div className="space-y-1.5 text-xs">
            <strong className="text-slate-200 block">How This Product Works:</strong>
            <ul className="space-y-1 text-slate-300">
              {activeProgram.keyFeatures.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Investor Checklist if present (Condos) */}
          {activeProgram.investorChecklist && (
            <div className="p-3 bg-slate-900/90 border border-slate-700/60 rounded-lg text-xs space-y-2">
              <strong className="text-amber-300 block flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                Condo Warrantability Underwriting Checklist:
              </strong>
              <div className="space-y-1 text-slate-300">
                {activeProgram.investorChecklist.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-cyan-400 font-mono font-bold">[{idx + 1}]</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pros & Cons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800">
            <div className="space-y-1">
              <strong className="text-emerald-400 block">Advantages:</strong>
              {activeProgram.pros.map((p, idx) => (
                <div key={idx} className="text-slate-400 flex items-start gap-1.5">
                  <span className="text-emerald-400">+</span>
                  <span>{p}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <strong className="text-rose-400 block">Trade-Offs:</strong>
              {activeProgram.cons.map((c, idx) => (
                <div key={idx} className="text-slate-400 flex items-start gap-1.5">
                  <span className="text-rose-400">-</span>
                  <span>{c}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ModalContainer>
  );
};
