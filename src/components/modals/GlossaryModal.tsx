import React, { useMemo, useState } from 'react';
import { ModalContainer } from './ModalContainer';
import { GLOSSARY_STAGE_ORDER, GLOSSARY_TERMS } from '../../data/glossaryData';
import { Search } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialTerm?: string;
}

export const GlossaryModal: React.FC<Props> = ({ isOpen, onClose, initialTerm }) => {
  const [searchTerm, setSearchTerm] = useState<string>(initialTerm || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStage, setSelectedStage] = useState<string>('All');
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => [...new Set(GLOSSARY_TERMS.map((item) => item.category))].sort((a, b) => a.localeCompare(b)),
    []
  );
  const stages = useMemo(
    () =>
      [...new Set(GLOSSARY_TERMS.map((item) => item.stage))].sort((a, b) => {
        const orderA = GLOSSARY_STAGE_ORDER.indexOf(a);
        const orderB = GLOSSARY_STAGE_ORDER.indexOf(b);
        return (
          (orderA === -1 ? GLOSSARY_STAGE_ORDER.length : orderA) -
            (orderB === -1 ? GLOSSARY_STAGE_ORDER.length : orderB) ||
          a.localeCompare(b)
        );
      }),
    []
  );

  const filtered = useMemo(() => GLOSSARY_TERMS.filter((term) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch = !query || [
      term.term,
      term.category,
      term.stage,
      term.definition,
      term.comparison,
      term.whyItMatters,
    ].some((value) => value.toLowerCase().includes(query));
    const matchesCat = selectedCategory === 'All' || term.category === selectedCategory;
    const matchesStage = selectedStage === 'All' || term.stage === selectedStage;
    return matchesSearch && matchesCat && matchesStage;
  }), [searchTerm, selectedCategory, selectedStage]);
  const pageSize = 16;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleTerms = filtered.slice((page - 1) * pageSize, page * pageSize);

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
            placeholder="Search term, category, stage, or meaning..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value);
              setPage(1);
            }}
            aria-label="Filter glossary by category"
            className="rounded-lg border border-slate-700 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="All">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select
            value={selectedStage}
            onChange={(event) => {
              setSelectedStage(event.target.value);
              setPage(1);
            }}
            aria-label="Filter glossary by stage"
            className="rounded-lg border border-slate-700 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="All">All stages</option>
            {stages.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
          </select>
        </div>
      </div>

      {/* Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleTerms.map((item) => (
          <div
            key={item.term}
            className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 pb-2 border-b border-slate-800">
                <span className="text-base font-bold text-cyan-700">{item.term}</span>
                <span className="text-xs text-slate-600">
                  {item.category} · {item.stage}
                </span>
              </div>

              <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">
                {item.definition}
              </p>

              <div className="p-2.5 bg-slate-900/80 rounded-lg text-sm mt-3 text-slate-700 space-y-1">
                <strong className="text-cyan-700 block">Think of it like</strong>
                <p className="leading-relaxed">{item.comparison}</p>
              </div>

              <div className="mt-3 text-sm text-slate-700 leading-relaxed">
                <strong className="text-emerald-700 block">Why a realtor cares</strong>
                {item.whyItMatters}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-xs text-slate-400">
          No terms matching "{searchTerm}". Try changing your search or filters.
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>
          {filtered.length === 0
            ? 'No matching terms'
            : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length} terms`}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span aria-live="polite">Page {page} of {pageCount}</span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
            disabled={page >= pageCount}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </ModalContainer>
  );
};
