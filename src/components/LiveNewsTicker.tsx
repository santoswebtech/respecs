import React, { useEffect, useState } from 'react';
import { NewsItem } from '../types';
import { ChevronLeft, ChevronRight, ExternalLink, Newspaper, Pause, Play } from 'lucide-react';

interface Props {
  newsFeed: NewsItem[];
  isLive?: boolean;
}

export const LiveNewsTicker: React.FC<Props> = ({ newsFeed, isLive }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (newsFeed.length <= 1 || isPaused) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % newsFeed.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [newsFeed.length, isPaused]);

  useEffect(() => {
    if (activeIndex >= newsFeed.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, newsFeed.length]);

  if (!newsFeed || newsFeed.length === 0) {
    return (
      <div className="w-full bg-slate-950 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-3 text-xs text-slate-400">
          <Newspaper className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-semibold text-slate-300 whitespace-nowrap">Live News Ticker</span>
          <span className="text-slate-600">·</span>
          <span>Loading Federal Reserve & bond market headlines...</span>
        </div>
      </div>
    );
  }

  const currentItem = newsFeed[activeIndex] || newsFeed[0];
  const prevHeadline = () =>
    setActiveIndex((prev) => (prev - 1 + newsFeed.length) % newsFeed.length);
  const nextHeadline = () =>
    setActiveIndex((prev) => (prev + 1) % newsFeed.length);

  return (
    <div
      className="w-full bg-slate-950 border-b border-slate-800/80"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
        {/* Left Label */}
        <div className="flex items-center gap-2 shrink-0 pr-3 border-r border-slate-800">
          <Newspaper className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-200 whitespace-nowrap">
            {isLive ? 'Live News Ticker' : 'Market Headlines'}
          </span>
        </div>

        {/* Headline Row */}
        <div className="flex-1 min-w-0 flex items-center gap-2 text-xs">
          <span className="text-[11px] font-mono text-cyan-400 shrink-0 whitespace-nowrap">
            {currentItem.source}
          </span>
          <span className="text-slate-600 shrink-0" aria-hidden="true">
            ·
          </span>
          <a
            href={currentItem.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-200 hover:text-cyan-300 transition-colors truncate flex items-center gap-1.5"
            title={currentItem.title}
          >
            <span className="truncate">{currentItem.title}</span>
            <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
          </a>
          <span className="hidden md:inline text-[11px] font-mono text-slate-500 shrink-0 whitespace-nowrap tabular-nums">
            {currentItem.isoDate}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-slate-800">
          <span className="hidden sm:inline text-[10px] font-mono text-slate-500 mr-1 tabular-nums">
            {activeIndex + 1}/{newsFeed.length}
          </span>
          <button
            type="button"
            onClick={prevHeadline}
            aria-label="Previous news headline"
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume news ticker' : 'Pause news ticker'}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={nextHeadline}
            aria-label="Next news headline"
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
