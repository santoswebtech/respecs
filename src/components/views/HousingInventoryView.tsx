import React from 'react';
import { HousingInventoryTab, LocationData } from '../../types';
import { InteractiveChart } from '../InteractiveChart';
import { SubmarketHeatMap } from '../SubmarketHeatMap';
import { ChevronDown, Clock, DollarSign, Home, MapPin } from 'lucide-react';

interface Props {
  activeTab: HousingInventoryTab;
  onChangeTab: (tab: HousingInventoryTab) => void;
  locations: LocationData[];
  currentLocation: LocationData;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
}

const TABS: Array<{ id: HousingInventoryTab; label: string }> = [
  { id: 'supply', label: 'Supply' },
  { id: 'value', label: 'Value' },
  { id: 'velocity', label: 'Velocity' },
  { id: 'local_market', label: 'Based on Local Market' },
];

export const HousingInventoryView: React.FC<Props> = ({
  activeTab,
  onChangeTab,
  locations,
  currentLocation,
  selectedLocationId,
  onSelectLocation,
}) => {
  const priceToIncome = (
    currentLocation.medianListingPrice / currentLocation.medianHouseholdIncome
  ).toFixed(1);
  const rentValue = currentLocation.medianGrossRent ?? currentLocation.averageRent;
  const rentLabel =
    currentLocation.medianGrossRent !== undefined ? 'Median Gross Rent' : 'Reference Rent';

  return (
    <div className="space-y-6">
      {/* View Header + Metro Switcher + Submenu Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-400 font-semibold">
            <MapPin className="w-3.5 h-3.5" />
            <span>Housing Inventory</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">
              {currentLocation.name}, {currentLocation.state}
            </span>
            {currentLocation.isLive && currentLocation.liveAsOf && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-400 font-mono">
                  Realtor.com ({currentLocation.liveAsOf})
                </span>
              </>
            )}
            {currentLocation.demographicsAsOf && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-400 font-mono">
                  {currentLocation.demographicsProvider ?? 'Census ACS'} (
                  {currentLocation.demographicsAsOf})
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {currentLocation.name} Supply, Value & Velocity
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select
              aria-label="Select metro market"
              value={selectedLocationId}
              onChange={(e) => onSelectLocation(e.target.value)}
              className="appearance-none bg-slate-900 border border-slate-700 hover:border-cyan-500 rounded-xl px-3.5 py-2 pr-8 text-xs font-semibold text-white cursor-pointer"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id} className="bg-slate-900">
                  {loc.name}, {loc.state}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-cyan-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Submenu 1: Supply */}
      {activeTab === 'supply' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Active Listings</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {currentLocation.activeInventory.toLocaleString()}
              </div>
              <span className="text-xs font-mono text-amber-400">
                {currentLocation.activeInventoryYoY > 0 ? '+' : ''}
                {currentLocation.activeInventoryYoY}% YoY
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Months of Supply</span>
              <div className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
                {currentLocation.monthsOfSupply} mo
              </div>
              <span className="text-xs text-slate-400">Balanced norm: 4.5–5.5 mo</span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">New Listings (30d)</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {currentLocation.newListingCount.toLocaleString()}
              </div>
              <span className="text-xs text-slate-400">Fresh seller inflow</span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Pending Contracts</span>
              <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                {currentLocation.pendingSalesCount.toLocaleString()}
              </div>
              <span className="text-xs text-slate-400">Under-contract demand</span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
            <InteractiveChart
              data={currentLocation.historicalInventory}
              title={`${currentLocation.historicalInventory.length}-Month Active Inventory & Pending Sales (${currentLocation.name})`}
              primaryLabel="Active Inventory"
              secondaryLabel="Pending Sales"
              color="cyan"
              height={260}
            />
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Home className="w-4 h-4 text-cyan-400" />
              <span>Supply Absorption Takeaway</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              At {currentLocation.monthsOfSupply} months of supply ({currentLocation.marketType}), buyers in {currentLocation.name} see {currentLocation.activeInventory.toLocaleString()} active homes competing for {currentLocation.pendingSalesCount.toLocaleString()} monthly pending buyers.
            </p>
          </div>
        </div>
      )}

      {/* Submenu 2: Value */}
      {activeTab === 'value' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Median Listing Price</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                ${currentLocation.medianListingPrice.toLocaleString()}
              </div>
              <span
                className={`text-xs font-mono ${
                  currentLocation.medianListingPriceYoY >= 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {currentLocation.medianListingPriceYoY >= 0 ? '+' : ''}
                {currentLocation.medianListingPriceYoY}% YoY
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Median Price / SqFt</span>
              <div className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
                ${currentLocation.pricePerSqFt}/sqft
              </div>
              <span className="text-xs font-mono text-slate-400">
                {currentLocation.pricePerSqFtYoY >= 0 ? '+' : ''}
                {currentLocation.pricePerSqFtYoY}% YoY
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">List-to-Sale Ratio</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {currentLocation.listToSaleRatio}%
              </div>
              <span className="text-xs text-slate-400">
                Avg discount: {(100 - currentLocation.listToSaleRatio).toFixed(1)}%
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Price-to-Income Ratio</span>
              <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                {priceToIncome}x
              </div>
              <span className="text-xs text-slate-400">
                Median HH Income
                {currentLocation.demographicsAsOf
                  ? ` · Census ACS ${currentLocation.demographicsAsOf}`
                  : ' · Reference'}
                : ${currentLocation.medianHouseholdIncome.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
            <InteractiveChart
              data={currentLocation.historicalPrices}
              title={`${currentLocation.historicalPrices.length}-Month Median Listing Price Trend (${currentLocation.name})`}
              primaryLabel="Median Price"
              unitPrefix="$"
              color="emerald"
              height={260}
            />
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Valuation & Negotiation Power</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              With homes closing at {currentLocation.listToSaleRatio}% of asking price and the {rentLabel.toLowerCase()} at ${rentValue.toLocaleString()}/mo, buyers can benchmark seller concessions against monthly payment relief.
            </p>
          </div>
        </div>
      )}

      {/* Submenu 3: Velocity */}
      {activeTab === 'velocity' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Median Days on Market</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {currentLocation.medianDaysOnMarket} Days
              </div>
              <span className="text-xs font-mono text-amber-400">
                {currentLocation.medianDaysOnMarketYoY > 0
                  ? `+${currentLocation.medianDaysOnMarketYoY}d slower YoY`
                  : `${currentLocation.medianDaysOnMarketYoY}d faster YoY`}
              </span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Listings With Price Cuts</span>
              <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                {currentLocation.priceCutPercent}%
              </div>
              <span className="text-xs text-slate-400">Share cutting original list price</span>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 block mb-1">Market Pace Classification</span>
              <div className="text-xl font-bold text-cyan-400">
                {currentLocation.marketType}
              </div>
              <span className="text-xs text-slate-400">Absorption: {currentLocation.monthsOfSupply} mo</span>
            </div>
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
            <InteractiveChart
              data={currentLocation.historicalDaysOnMarket}
              title={`${currentLocation.historicalDaysOnMarket.length}-Month Days on Market Velocity (${currentLocation.name})`}
              primaryLabel="Median DOM"
              unitSuffix=" d"
              color="amber"
              height={260}
            />
          </div>

          <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Seller Concession Leverage</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              When {currentLocation.priceCutPercent}% of active listings reduce price and median DOM sits at {currentLocation.medianDaysOnMarket} days, sellers often favor funding a 2-1 rate buydown over cutting list price further.
            </p>
          </div>
        </div>
      )}

      {/* Submenu 4: Based on Local Market */}
      {activeTab === 'local_market' && (
        <div className="space-y-6">
          <SubmarketHeatMap
            key={`heatmap-inv-${currentLocation.id}`}
            location={currentLocation}
          />

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h2 className="text-base font-bold text-white">
                Cross-Metro Comparison Matrix
              </h2>
              <p className="text-xs text-slate-400">
                Click any metro row to switch all local housing metrics, DPA grants, and calculators.
                Rent uses Census ACS median gross rent when available; otherwise it shows the reference estimate.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 font-mono">
                  <tr>
                    <th className="py-3 px-4">Metro Market</th>
                    <th className="py-3 px-4 text-right">Median Price</th>
                    <th className="py-3 px-4 text-right">$/SqFt</th>
                    <th className="py-3 px-4 text-right">Active Units</th>
                    <th className="py-3 px-4 text-right">Supply</th>
                    <th className="py-3 px-4 text-right">Median DOM</th>
                    <th className="py-3 px-4 text-right">Price Cuts</th>
                    <th className="py-3 px-4 text-right">Rent Benchmark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 font-mono tabular-nums">
                  {locations.map((loc) => {
                    const isSelected = loc.id === selectedLocationId;
                    return (
                      <tr
                        key={loc.id}
                        onClick={() => onSelectLocation(loc.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-cyan-500/10 text-white'
                            : 'hover:bg-slate-800/50 text-slate-300'
                        }`}
                      >
                        <td className="py-3 px-4 font-sans font-semibold text-white">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelectLocation(loc.id);
                            }}
                            className="text-left font-semibold text-inherit underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500"
                          >
                            {loc.name}, {loc.state}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          ${loc.medianListingPrice.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right text-cyan-300">
                          ${loc.pricePerSqFt}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {loc.activeInventory.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">{loc.monthsOfSupply} mo</td>
                        <td className="py-3 px-4 text-right">{loc.medianDaysOnMarket}d</td>
                        <td className="py-3 px-4 text-right text-amber-300">
                          {loc.priceCutPercent}%
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-400">
                          ${(loc.medianGrossRent ?? loc.averageRent).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
