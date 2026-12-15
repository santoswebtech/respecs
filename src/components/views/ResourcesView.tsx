import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, BookOpen, Expand, FileText, X } from 'lucide-react';

interface ResourceDocument {
  title: string;
  description: string;
  fileName: string;
  href: string;
}

const RESOURCE_DOCUMENTS: ResourceDocument[] = [
  {
    title: 'Home Buying Roadmap',
    description:
      'A practical, step-by-step guide to help buyers understand the path from getting ready to closing day.',
    fileName: 'PlotPulse-Home-Buying-Roadmap.pdf',
    href: '/assets/resources/PlotPulse-Home-Buying-Roadmap.pdf',
  },
  {
    title: 'Lender Document Checklist',
    description:
      'A handy checklist of common documents lenders may request while reviewing a mortgage application.',
    fileName: 'PlotPulse-Lender-Document-Checklist.pdf',
    href: '/assets/resources/PlotPulse-Lender-Document-Checklist.pdf',
  },
];

export const ResourcesView: React.FC = () => {
  const [expandedDocument, setExpandedDocument] = useState<ResourceDocument | null>(null);

  useEffect(() => {
    if (!expandedDocument) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpandedDocument(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedDocument]);

  return (
    <>
      <section className="space-y-6">
        <div className="rounded-2xl border border-[#DCE9E3] bg-white p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="rounded-xl bg-[#E5F4EF] p-3 text-[#0F766E]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0F766E]">
                PlotPulse resources
              </p>
              <h1 className="mt-1 text-2xl font-black text-[#1E293B] sm:text-3xl">
                Helpful guides for the home-buying journey
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#64748B]">
                Preview each guide here, open a larger reading view, or download a copy to
                keep and share.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {RESOURCE_DOCUMENTS.map((document) => (
            <article
              key={document.fileName}
              className="overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-sm"
            >
              <div className="relative h-72 overflow-hidden bg-[#F1F5F2]">
                <iframe
                  title={`${document.title} preview`}
                  src={`${document.href}#page=1&toolbar=0&navpanes=0&view=FitH`}
                  className="pointer-events-none h-full w-full border-0"
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  onClick={() => setExpandedDocument(document)}
                  aria-label={`Expand ${document.title} preview`}
                  className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-slate-900/50 via-transparent to-transparent p-4 text-sm font-extrabold text-white opacity-0 transition-opacity hover:opacity-100 focus:opacity-100 focus:outline-none focus:ring-4 focus:ring-inset focus:ring-[#0F766E]"
                >
                  <span className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 shadow-lg">
                    <Expand className="h-4 w-4" aria-hidden="true" />
                    Expand preview
                  </span>
                </button>
              </div>
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-extrabold text-[#1E293B]">{document.title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
                      {document.description}
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedDocument(document)}
                    className="rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-[#0B625C] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-2"
                  >
                    View guide
                  </button>
                  <a
                    href={document.href}
                    download={document.fileName}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CFE3DC] px-4 py-2.5 text-xs font-extrabold text-[#0F766E] transition-colors hover:bg-[#EDF6F2] focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:ring-offset-2"
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    Download PDF
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {expandedDocument && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setExpandedDocument(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="resource-preview-title"
            className="flex h-[min(94vh,1000px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#FFFCF7] shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 border-b border-[#D9E5DF] px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#0F766E]">
                  Resource preview
                </p>
                <h2 id="resource-preview-title" className="truncate text-base font-extrabold text-[#1E293B]">
                  {expandedDocument.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={expandedDocument.href}
                  download={expandedDocument.fileName}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#0B625C]"
                >
                  <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Download PDF</span>
                  <span className="sm:hidden">Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setExpandedDocument(null)}
                  aria-label="Close preview"
                  className="rounded-lg border border-[#D9E5DF] p-2 text-[#475569] hover:bg-[#EDF6F2]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>
            <iframe
              title={expandedDocument.title}
              src={`${expandedDocument.href}#view=FitH`}
              className="min-h-0 flex-1 border-0 bg-slate-100"
            />
          </section>
        </div>
      )}
    </>
  );
};
