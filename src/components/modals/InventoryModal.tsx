import React from 'react';
import { ModalContainer } from './ModalContainer';
import { LocationData } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { TrendingDown, TrendingUp, AlertCircle, Building2, Layers } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  location: LocationData;
}

export const InventoryModal: React.FC<Props> = ({ isOpen, onClose, location }) => {
  return (
    <ModalContainer
      isOpen={isOpen}
      onClose={onClose}
      category="Housing Supply & Absorption"
      title={`${location.name} Active Residential Inventory Trends`}
      subtitle={`Comprehensive analysis of available housing stock, absorption rates, and price reduction velocity across the ${location.name} metro.`}
      maxWidth="max-w-5xl"
    >
      {/* Key Metric Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Active Homes for Sale</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white">
              {location.activeInventory.toLocaleString()}
            </span>
            <span
              className={`text-xs font-semibold flex items-center font-mono ${
                location.activeInventoryYoY > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {location.activeInventoryYoY > 0 ? '+' : ''}
              {location.activeInventoryYoY}% YoY
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Units available on MLS</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Months of Supply (Absorption)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-cyan-400">
              {location.monthsOfSupply} mo
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {location.monthsOfSupply >= 5 ? 'Buyer Favor' : location.monthsOfSupply <= 2.5 ? 'Seller Favor' : 'Balanced'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">4-6 months is balanced market</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Listings with Price Cuts</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-amber-400">
              {location.priceCutPercent}%
            </span>
            <span className="text-xs text-slate-400 font-mono">Active</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Seller concession indicator</span>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
          <span className="text-xs text-slate-400 block mb-1">Monthly New vs Pending</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white">
              {location.newListingCount.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              / {location.pendingSalesCount.toLocaleString()} pend
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Supply inflow vs contract pace</span>
        </div>
      </div>

      {/* Historical Inventory Chart */}
      <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl">
        <InteractiveChart
          data={location.historicalInventory}
          title="12-Month Active Inventory Volume & Pending Contracts"
          primaryLabel="Active Listings"
          secondaryLabel="Pending Contracts"
          color="cyan"
          unitSuffix=" homes"
          height={240}
        />
      </div>

      {/* Submarket Inventory Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-cyan-400" />
            Submarket Inventory Concentration & Price Reduction Rates
          </h3>
          <span className="text-xs text-slate-400">Sorted by neighborhood supply growth</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 font-semibold">Submarket / Neighborhood</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold text-right">Active Listings</th>
                <th className="py-3 px-4 font-semibold text-right">YoY Inventory Shift</th>
                <th className="py-3 px-4 font-semibold text-right">Price Cuts %</th>
                <th className="py-3 px-4 font-semibold text-right">Days on Market</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
              {location.submarkets.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-sans font-medium text-white">{sub.name}</td>
                  <td className="py-3 px-4 font-sans text-slate-400">{sub.type}</td>
                  <td className="py-3 px-4 text-right text-slate-200">{sub.activeListings.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-semibold">
                    <span className={sub.inventoryYoY > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                      {sub.inventoryYoY > 0 ? '+' : ''}
                      {sub.inventoryYoY}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-amber-300">{sub.priceCutRate}%</td>
                  <td className="py-3 px-4 text-right text-slate-300">{sub.daysOnMarket} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strategic Takeaway Card */}
      <div className="p-4 bg-slate-800/40 border border-slate-700/60 rounded-xl flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-slate-300">
          <strong className="text-white block mb-0.5">Market Action Summary for {location.name}:</strong>
          With an absorption rate of {location.monthsOfSupply} months and {location.priceCutPercent}% of listings reducing prices, buyers have significant negotiation power. Sellers are frequently agreeing to 2-1 buydown seller concessions (costing $8,000–$12,000) or closing cost assistance rather than cutting the headline purchase price further.
        </div>
      </div>
    </ModalContainer>
  );
};
