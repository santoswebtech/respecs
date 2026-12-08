import React, { useState } from 'react';
import { LocationData, SubmarketData } from '../types';
import { MapPin, TrendingUp, TrendingDown, Layers, Flame, ArrowUpRight } from 'lucide-react';

interface Props {
  location: LocationData;
  onSelectSubmarket?: (sub: SubmarketData) => void;
}

type HeatMetric = 'pricePerSqFt' | 'inventoryYoY' | 'daysOnMarket' | 'priceCutRate' | 'rentalYield';

export const SubmarketHeatMap: React.FC<Props> = ({ location, onSelectSubmarket }) => {
  const [activeMetric, setActiveMetric] = useState<HeatMetric>('pricePerSqFt');
  const [selectedSubmarketId, setSelectedSubmarketId] = useState<string>(location.submarkets[0]?.id);

  // Automatically update selected submarket when location changes
  React.useEffect(() => {
    if (location.submarkets.length > 0) {
      setSelectedSubmarketId(location.submarkets[0].id);
    }
  }, [location.id]);

  const selectedSubmarket =
    location.submarkets.find((s) => s.id === selectedSubmarketId) || location.submarkets[0];

  const metrics: { id: HeatMetric; label: string; unit: string; format: (v: number) => string }[] = [
    { id: 'pricePerSqFt', label: 'Price / SqFt', unit: '$/sqft', format: (v) => `$${v}/sqft` },
    { id: 'inventoryYoY', label: 'Supply Shift (YoY)', unit: '%', format: (v) => `${v > 0 ? '+' : ''}${v}%` },
    { id: 'daysOnMarket', label: 'Days on Market', unit: 'days', format: (v) => `${v} days` },
    { id: 'priceCutRate', label: 'Price Reductions', unit: '%', format: (v) => `${v}% cuts` },
    { id: 'rentalYield', label: 'Gross Rental Yield', unit: '%', format: (v) => `${v}% yield` },
  ];

  const currentMetricDef = metrics.find((m) => m.id === activeMetric)!;

  // Calculate min & max for normalized heat calculation
  const values = location.submarkets.map((s) => s[activeMetric] as number);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const getHeatIntensity = (val: number) => {
    return Math.max(0.15, Math.min(0.95, (val - minVal) / range));
  };

  const getHeatColorStyle = (intensity: number) => {
    // Generate an authentic cyan-to-indigo or amber gradient depending on metric
    if (activeMetric === 'priceCutRate' || activeMetric === 'inventoryYoY') {
      // higher is warmer amber
      return {
        backgroundColor: `rgba(245, 158, 43, ${0.1 + intensity * 0.35})`,
        borderColor: `rgba(245, 158, 43, ${0.2 + intensity * 0.6})`,
      };
    }
    // standard cyan/emerald heat
    return {
      backgroundColor: `rgba(15, 118, 110, ${0.1 + intensity * 0.35})`,
      borderColor: `rgba(15, 118, 110, ${0.2 + intensity * 0.6})`,
    };
  };

  return (
    <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-4">
      {/* Header and Metric Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-1">
            <Flame className="w-4 h-4 text-cyan-400" />
            <span>Micro-Location Heat Map</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">{location.name} Submarket Velocity</span>
          </div>
          <h3 className="text-base font-bold text-white">
            Neighborhood Heat Intensity by {currentMetricDef.label}
          </h3>
        </div>

        {/* Metric Switcher */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          {metrics.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={activeMetric === m.id}
              onClick={() => setActiveMetric(m.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeMetric === m.id
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Heat Map Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {location.submarkets.map((sub) => {
          const val = sub[activeMetric] as number;
          const intensity = getHeatIntensity(val);
          const heatStyle = getHeatColorStyle(intensity);
          const isSelected = selectedSubmarket.id === sub.id;

          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => {
                setSelectedSubmarketId(sub.id);
                if (onSelectSubmarket) onSelectSubmarket(sub);
              }}
              aria-pressed={isSelected}
              aria-label={`${sub.name}, ${currentMetricDef.format(val)}`}
              style={heatStyle}
              className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group ${
                isSelected ? 'ring-2 ring-cyan-400 shadow-lg' : 'hover:scale-[1.01]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <span className="text-xs font-bold text-white block group-hover:text-cyan-200 transition-colors">
                    {sub.name}
                  </span>
                  <span className="text-[11px] text-slate-400">{sub.type}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold font-mono text-white tabular-nums block">
                    {currentMetricDef.format(val)}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono" title="Heat score: 100 is hottest in the valley">
                    {Math.round(intensity * 100)}% = {intensity >= 0.67 ? 'hottest' : intensity >= 0.34 ? 'active' : 'cooler'}
                  </span>
                </div>
              </div>

              {/* Mini telemetry strip */}
              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800/60 text-[10px] font-mono tabular-nums text-slate-300">
                <div>
                  <span className="text-slate-500 block">MEDIAN</span>
                  <span>${Math.round(sub.medianPrice / 1000)}k</span>
                </div>
                <div>
                  <span className="text-slate-500 block">LISTINGS</span>
                  <span>{sub.activeListings}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block">DOM</span>
                  <span>{sub.daysOnMarket}d</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Submarket Spotlight Drawer */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-bold text-white">{selectedSubmarket.name}</span>
            <span className="text-xs text-slate-400">· {selectedSubmarket.type}</span>
          </div>
          <p className="text-xs text-slate-300">
            Median listing price is <strong className="text-white">${selectedSubmarket.medianPrice.toLocaleString()}</strong> (${selectedSubmarket.pricePerSqFt}/sqft) with <strong className="text-cyan-300">{selectedSubmarket.activeListings}</strong> active units.
            {selectedSubmarket.priceCutRate > 40
              ? ' High price reduction concentration enables aggressive buyer concessions.'
              : ' Strong price resilience with fast contract turnaround.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right font-mono">
            <span className="text-[10px] text-slate-500 block uppercase">Rental Yield Profile</span>
            <span className="text-sm font-bold text-emerald-400">{selectedSubmarket.rentalYield}% Gross Yield</span>
          </div>
        </div>
      </div>
    </div>
  );
};
