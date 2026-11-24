import React from 'react';
import { ModalContainer } from './ModalContainer';
import { LocationData } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { DollarSign, TrendingDown, TrendingUp, Sparkles, Tag } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  location: LocationData;
}

export const PriceTrendModal: React.FC<Props> = ({ isOpen, onClose, location }) => {
  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Valuation & Pricing Metrics"
      title={`${location.name} Median Price & Valuation Trends`}
      subtitle={`Tracking price per square foot appreciation, list-to-sale price realization, and pricing brackets throughout ${location.name}.`}
      maxWidth="max-w-5xl"
    >
      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Median Listing Price</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white tabular-nums">
              ${location.medianListingPrice.toLocaleString()}
            </span>
            <span
              className={`text-xs font-semibold font-mono ${
                location.medianListingPriceYoY >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {location.medianListingPriceYoY >= 0 ? '+' : ''}
              {location.medianListingPriceYoY}%
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Metro-wide residential</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Median Price per Sq Ft</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
              ${location.pricePerSqFt}
            </span>
            <span
              className={`text-xs font-semibold font-mono ${
                location.pricePerSqFtYoY >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {location.pricePerSqFtYoY >= 0 ? '+' : ''}
              {location.pricePerSqFtYoY}%
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Finished living area</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">List-to-Sale Ratio</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white tabular-nums">
              {location.listToSaleRatio}%
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {location.listToSaleRatio > 100 ? 'Over Asking' : 'Under Asking'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Contract vs list realization</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Median Household Income</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white tabular-nums">
              ${location.medianHouseholdIncome.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            Price-to-income: {(location.medianListingPrice / location.medianHouseholdIncome).toFixed(1)}x
          </span>
        </div>
      </div>

      {/* Historical Price Chart */}
      <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl">
        <InteractiveChart
          data={location.historicalPrices}
          title="12-Month Median Listing Price & Price Per Square Foot"
          primaryLabel="Median Price"
          secondaryLabel="$/SqFt"
          unitPrefix="$"
          color="cyan"
          height={230}
        />
      </div>

      {/* Submarket Price/SqFt Comparison */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">
          Neighborhood Price per Square Foot & Median Price Breakdown
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {location.submarkets.map((sub) => (
            <div key={sub.id} className="p-3.5 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-white block">{sub.name}</span>
                  <span className="text-[11px] text-slate-400">{sub.type}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-xs font-bold">
                  ${sub.pricePerSqFt}/sqft
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-800/80 font-mono">
                <span className="text-slate-400">Median Price:</span>
                <span className="text-slate-200 font-semibold">${sub.medianPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-400">Rental Yield:</span>
                <span className="text-emerald-400">{sub.rentalYield}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalContainer>
  );
};
