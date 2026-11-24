import React, { useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { GLOSSARY_TERMS } from '../../data/glossaryData';
import { GlossaryTerm } from '../../types';
import { Search, BookOpen, Calculator, HelpCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTerm?: string;
}

export const GlossaryModal: React.FC<Props> = ({ isOpen, onClose, initialTerm }) => {
  const [searchTerm, setSearchTerm] = useState<string>(initialTerm || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Loan Products', 'Lending Rules', 'Calculations', 'Markets & Bonds'];

  const filtered = GLOSSARY_TERMS.filter((t) => {
    const matchesSearch =
      t.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.definition.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Knowledge Base & Rules"
      title="Mortgage & Real Estate Definitions Guide"
      subtitle="Plain-language definitions, qualification rules, and mathematical formulas for essential mortgage and housing terms."
      maxWidth="max-w-5xl"
    >
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search terms (e.g. DTI, MIP, DSCR, ITIN, Non-QM)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950/80 border border-slate-800 rounded-xl">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div
            key={item.term}
            className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-white font-mono">{item.term}</span>
                  <span className="text-xs text-slate-400">· {item.fullName}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                  {item.category}
                </span>
              </div>

              <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                {item.definition}
              </p>

              {/* Real World Example */}
              <div className="p-2.5 bg-slate-900/80 rounded-lg text-xs mt-3 text-slate-400 space-y-1">
                <strong className="text-cyan-400 block text-[11px]">Real-World Scenario:</strong>
                <p className="text-[11px] leading-relaxed">{item.example}</p>
              </div>
            </div>

            {/* Formula or Rule if present */}
            {item.keyFormula && (
              <div className="pt-2 border-t border-slate-800/80 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                <span>{item.keyFormula}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-xs text-slate-400">
          No terms matching "{searchTerm}". Try searching for DTI, FHA, CONV, DPA, NON-QM, DSCR, or ITIN.
        </div>
      )}
    </ModalContainer>
  );
};
