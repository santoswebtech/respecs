import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  MapPin,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { LiveMarketState } from '../../hooks/useLiveMarketData';
import {
  DepthLevel,
  HistoricalPoint,
  HousingInventoryTab,
  LocationData,
  MarketLowDownTab,
  TimeSeriesPoint,
} from '../../types';
import { InteractiveChart } from '../InteractiveChart';

interface Props {
  market: LiveMarketState;
  locations: LocationData[];
  currentLocation: LocationData;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  onNavigateMarketLowDown: (tab: MarketLowDownTab) => void;
  onNavigateHousingInventory: (tab: HousingInventoryTab) => void;
  depth: DepthLevel;
}

function asChartData(points: TimeSeriesPoint[], fallbackRate: number): HistoricalPoint[] {
  if (points.length > 0) {
    return points.slice(-52).map((point) => ({
      date: new Date(`${point.isoDate}T12:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
      }),
      value: point.value,
      secondaryValue: point.secondaryValue,
    }));
  }
  return [
    { date: 'Sep', value: 7.44 },
    { date: 'Nov', value: 7.12 },
    { date: 'Jan', value: 7.01 },
    { date: 'Mar', value: 6.82 },
    { date: 'May', value: 6.92 },
    { date: 'Today', value: fallbackRate },
  ];
}

function monthlyPrincipalAndInterest(
  loanAmount: number,
  annualRate: number,
  termMonths = 360
): number {
  const monthlyRate = annualRate / 100 / 12;
  if (monthlyRate === 0) return Math.round(loanAmount / termMonths);
  return Math.round(
    (loanAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))
  );
}

function findClosestRate(points: TimeSeriesPoint[], targetIsoDate: string): number | undefined {
  if (points.length === 0) return undefined;
  const target = new Date(`${targetIsoDate}T12:00:00`).getTime();
  return [...points].sort(
    (a, b) =>
      Math.abs(new Date(`${a.isoDate}T12:00:00`).getTime() - target) -
      Math.abs(new Date(`${b.isoDate}T12:00:00`).getTime() - target)
  )[0]?.value;
}

function isoDateDaysAgo(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function formatRateDelta(delta: number): string {
  if (Math.abs(delta) < 0.005) return '0.00';
  return Math.abs(delta).toFixed(2);
}

export const HomeSummaryView: React.FC<Props> = ({
  market,
  locations,
  currentLocation,
  selectedLocationId,
  onSelectLocation,
  onNavigateHousingInventory,
  depth,
}) => {
  const [copied, setCopied] = useState(false);
  const [paymentView, setPaymentView] = useState<'percent' | 'payment'>('percent');

  const rate = market.current30YearRate;
  const mortgageHistory = market.historicalSeries.mortgage30y;
  const latestMortgagePoint = mortgageHistory[mortgageHistory.length - 1];
  const latestMortgageDate = latestMortgagePoint?.isoDate;
  const previousMortgagePoint =
    mortgageHistory.length >= 2 ? mortgageHistory[mortgageHistory.length - 2] : undefined;
  const weekAgoRate =
    latestMortgageDate
      ? findClosestRate(mortgageHistory, isoDateDaysAgo(latestMortgageDate, 7))
      : undefined;
  const monthAgoRate =
    latestMortgageDate
      ? findClosestRate(mortgageHistory, isoDateDaysAgo(latestMortgageDate, 31))
      : undefined;
  const yearAgoRate =
    latestMortgageDate
      ? findClosestRate(mortgageHistory, isoDateDaysAgo(latestMortgageDate, 365))
      : undefined;
  const weekAgoRateValue = previousMortgagePoint?.value ?? weekAgoRate ?? rate;
  const rateChange = Number((rate - weekAgoRateValue).toFixed(2));
  const monthChange =
    monthAgoRate === undefined ? undefined : Number((rate - monthAgoRate).toFixed(2));
  const yearChange =
    yearAgoRate === undefined ? undefined : Number((rate - yearAgoRate).toFixed(2));
  const weeklyDirection = rateChange > 0.005 ? 'Up' : rateChange < -0.005 ? 'Down' : 'Unchanged';
  const monthlyPaymentChange =
    monthlyPrincipalAndInterest(400000, weekAgoRateValue) -
    monthlyPrincipalAndInterest(400000, rate);
  const rate30Source = market.indicators.find((indicator) => indicator.id === 'rate-30y');
  const spread = Math.round((rate - market.current10YearTreasury) * 100);
  const rateChartData = useMemo(
    () => asChartData(market.historicalSeries.mortgage30y, rate),
    [market.historicalSeries.mortgage30y, rate]
  );
  const chartData = useMemo(
    () =>
      paymentView === 'payment'
        ? rateChartData.map((point) => ({
            date: point.date,
            value: monthlyPrincipalAndInterest(400000, point.value),
            secondaryValue:
              point.secondaryValue === undefined
                ? undefined
                : monthlyPrincipalAndInterest(400000, point.secondaryValue, 180),
          }))
        : rateChartData,
    [paymentView, rateChartData]
  );

  const weeklyAmount = Math.abs(monthlyPaymentChange);
  const weeklyComparison =
    monthlyPaymentChange >= 0
      ? `$${weeklyAmount}/mo less`
      : `$${weeklyAmount}/mo more`;
  const talkingPoints =
    depth === 'short'
      ? `${weeklyDirection === 'Down' ? 'Good news:' : weeklyDirection === 'Up' ? 'Heads up:' : 'Latest:'} the 30-year rate is ${weeklyDirection === 'Unchanged' ? 'unchanged' : `${weeklyDirection.toLowerCase()} ${formatRateDelta(rateChange)} percentage point${Math.abs(rateChange) === 1 ? '' : 's'}`} this week at ${rate.toFixed(2)}%. On a $400K loan, that is about ${weeklyComparison} than last week.`
      : `The 30-year fixed rate is ${weeklyDirection === 'Unchanged' ? 'unchanged' : `${weeklyDirection.toLowerCase()} ${formatRateDelta(rateChange)} percentage point${Math.abs(rateChange) === 1 ? '' : 's'}`} this week at ${rate.toFixed(2)}%${
          yearChange === undefined
            ? '.'
            : `, ${yearChange > 0.005 ? 'up' : yearChange < -0.005 ? 'down' : 'unchanged'} ${formatRateDelta(yearChange)} percentage point${Math.abs(yearChange) === 1 ? '' : 's'} from ${yearAgoRate?.toFixed(2)}% a year ago`
        }.`;

  const copyText = async () => {
    await navigator.clipboard?.writeText(talkingPoints);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const paymentFor = (loan: number, yearAgo: boolean) => {
    return monthlyPrincipalAndInterest(loan, yearAgo ? (yearAgoRate ?? rate) : rate);
  };

  const hottest = [...currentLocation.submarkets].sort((a, b) => b.heatScore - a.heatScore).slice(0, 3);
  const coolest = [...currentLocation.submarkets].sort((a, b) => a.heatScore - b.heatScore).slice(0, 3);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0F766E]">Your rate weather</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Latest observation: {rate30Source?.asOf ?? 'Unavailable'} · Source: {rate30Source?.source ?? 'Mortgage market data'} · App refreshed {market.lastUpdated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
        <div className="relative">
          <select
            value={selectedLocationId}
            onChange={(event) => onSelectLocation(event.target.value)}
            className="appearance-none rounded-lg border border-[#CFE3DC] bg-white py-2 pl-3 pr-8 text-xs font-bold text-[#1E293B]"
            aria-label="Market location"
          >
            {locations.map((location) => (
              <option key={location.id} value={location.id}>{location.name}</option>
            ))}
          </select>
          <MapPin className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#0F766E]" />
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="rounded-2xl border border-[#DCE9E3] bg-white p-5 sm:p-7">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#64748B]">Today's 30-year fixed rate</p>
          <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2">
            <p className="text-6xl font-black leading-none tracking-[-0.06em] text-[#1E293B] sm:text-7xl">
              {rate.toFixed(2)}<span className="text-[0.55em]">%</span>
            </p>
            <div className={`mb-1 flex items-center gap-2 rounded-full px-3 py-2 text-sm font-extrabold ${rateChange > 0.005 ? 'bg-[#FFF1D6] text-[#A84F16]' : 'bg-[#DDF7F0] text-[#0F766E]'}`}>
              {rateChange > 0.005 ? <TrendingUp className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
              {weeklyDirection === 'Unchanged' ? 'Unchanged' : `${weeklyDirection} ${formatRateDelta(rateChange)} pts`} this week
            </div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-bold text-[#475569]">
            <span className="rounded-full bg-[#DDF7F0] px-2 py-1 text-xs text-[#0F766E]">Current PMMS</span>
            {weeklyDirection === 'Unchanged'
              ? 'No weekly change'
              : `${weeklyDirection} ${formatRateDelta(rateChange)} percentage point${Math.abs(rateChange) === 1 ? '' : 's'} this week`}
          </p>

          {depth !== 'short' && (
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#EDF1ED] pt-4">
              {[
                ['1 week', rateChange],
                ['1 month', monthChange],
                ['1 year', yearChange],
              ].map(([label, change]) => (
                <div key={label}>
                  <p className="text-[10px] font-bold uppercase text-[#64748B]">{label}</p>
                  <p className="mt-1 text-sm font-extrabold text-[#0F766E]">
                    {typeof change !== 'number'
                      ? 'Unavailable'
                      : Math.abs(change) < 0.005
                        ? 'Unchanged'
                        : `${change > 0 ? 'Up' : 'Down'} ${formatRateDelta(change)} pts`}
                  </p>
                </div>
              ))}
              {depth === 'dirty' && (
                <div className="col-span-3 grid grid-cols-3 gap-2 pt-2 text-xs">
                  <span className="text-[#64748B]">15-year fixed <b className="text-[#1E293B]">{market.current15YearRate.toFixed(2)}%</b></span>
                  <span className="text-[#64748B]">10-year Treasury <b className="text-[#1E293B]">{market.current10YearTreasury.toFixed(2)}%</b></span>
                  <span className="text-[#64748B]">Spread <b className="text-[#1E293B]">{spread} bps</b></span>
                </div>
              )}
            </div>
          )}

          {depth === 'short' && (
            <p className="mt-4 text-xs text-[#64748B]">
              <TrendingDown className="mr-1 inline h-3.5 w-3.5 text-[#2DB8A6]" />
              {yearAgoRate === undefined
                ? 'Year-over-year comparison unavailable'
                : `${yearChange && yearChange < 0 ? 'Lower' : yearChange && yearChange > 0 ? 'Higher' : 'Same'} than a year ago: ${yearAgoRate.toFixed(2)}% then, ${rate.toFixed(2)}% now`}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#F1D9B7] bg-[#FFF6E7] p-5 sm:p-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#A84F16]">Why it moved</p>
          <p className="mt-3 text-base font-bold leading-relaxed text-[#1E293B]">
            The latest PMMS observation is {weeklyDirection === 'Unchanged' ? 'unchanged' : `${weeklyDirection.toLowerCase()} ${formatRateDelta(rateChange)} percentage point${Math.abs(rateChange) === 1 ? '' : 's'}`} from the previous weekly survey. This card does not infer a causal market explanation.
          </p>
          {depth === 'short' ? (
            <div className="mt-5 border-t border-[#EED8B7] pt-4">
              <p className="text-[11px] font-extrabold uppercase text-[#64748B]">What it means in dollars</p>
              <p className="mt-1 text-2xl font-black text-[#0F766E]">{weeklyComparison}</p>
              <p className="text-sm text-[#64748B]">on a $400K loan, compared with last week</p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                ['Current survey', `${rate.toFixed(2)}% 30-year fixed`],
                ['Previous survey', `${weekAgoRateValue.toFixed(2)}% 30-year fixed`],
                ['Change', `${weeklyDirection === 'Unchanged' ? 'No change' : `${weeklyDirection} ${formatRateDelta(rateChange)} pts`}`],
              ].map(([cause, effect]) => (
                <div key={cause} className="rounded-xl border border-[#ECDDC5] bg-white/80 p-3">
                  <p className="text-xs font-bold text-[#1E293B]">{cause}</p>
                  <ArrowRight className="my-1 h-3.5 w-3.5 text-[#F59E2B]" />
                  <p className="text-xs text-[#64748B]">{effect}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[#F3D7AE] bg-[#FFF1D6] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#A84F16]">Say this to your client</p>
            <p className="mt-2 max-w-4xl text-sm font-bold leading-relaxed text-[#1E293B]">"{talkingPoints}"</p>
          </div>
          <button
            type="button"
            onClick={copyText}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-[#F59E2B] px-3 py-2 text-xs font-extrabold text-[#1E293B]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy text'}
          </button>
        </div>
      </section>

      {depth !== 'short' && (
        <section className="rounded-2xl border border-[#DCE9E3] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F766E]">The big picture</p>
              <h2 className="mt-1 text-xl font-black text-[#1E293B]">
                {yearAgoRate === undefined
                  ? 'Year-over-year rate comparison unavailable'
                  : yearChange === undefined || Math.abs(yearChange) < 0.005
                    ? 'Rates are unchanged from a year ago'
                    : `Rates are ${formatRateDelta(yearChange)} pts ${yearChange < 0 ? 'lower' : 'higher'} than a year ago`}
              </h2>
            </div>
            <div className="flex rounded-lg border border-[#DCE9E3] p-1">
              <button type="button" aria-pressed={paymentView === 'percent'} onClick={() => setPaymentView('percent')} className={`rounded-md px-3 py-1.5 text-xs font-bold ${paymentView === 'percent' ? 'bg-[#0F766E] text-white' : 'text-[#64748B]'}`}>% Rate</button>
              <button type="button" aria-pressed={paymentView === 'payment'} onClick={() => setPaymentView('payment')} className={`rounded-md px-3 py-1.5 text-xs font-bold ${paymentView === 'payment' ? 'bg-[#0F766E] text-white' : 'text-[#64748B]'}`}>$ Payment</button>
            </div>
          </div>
          <div className="mt-4">
            <InteractiveChart
              data={chartData}
              primaryLabel={paymentView === 'payment' ? '$400K loan, 30-year P&I' : '30-year fixed'}
              secondaryLabel={
                paymentView === 'payment'
                  ? '15-year P&I'
                  : depth === 'more' || depth === 'dirty'
                    ? '15-year fixed'
                    : undefined
              }
              unitPrefix={paymentView === 'payment' ? '$' : ''}
              unitSuffix={paymentView === 'payment' ? '' : '%'}
              color="emerald"
              height={250}
            />
          </div>
          {paymentView === 'payment' && (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[300000, 400000, 500000].map((loan) => (
                <div key={loan} className="rounded-xl bg-[#F7FAF8] p-3">
                  <p className="text-xs font-bold text-[#64748B]">${loan / 1000}K loan</p>
                  <p className="mt-1 text-sm font-black text-[#1E293B]">${paymentFor(loan, true).toLocaleString()} · ${paymentFor(loan, false).toLocaleString()} now</p>
                  <p className="mt-1 text-xs font-bold text-[#0F766E]">Save ${(paymentFor(loan, true) - paymentFor(loan, false)).toLocaleString()}/mo</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-[#DCE9E3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0F766E]">Your market · {currentLocation.name}</p>
            <h2 className="mt-1 text-xl font-black text-[#1E293B]">{currentLocation.marketType}</h2>
          </div>
          <button type="button" onClick={() => onNavigateHousingInventory('supply')} className="rounded-lg border border-[#CFE3DC] px-3 py-2 text-xs font-extrabold text-[#0F766E]">
            See My Market
          </button>
        </div>

        <div className="mt-5">
          <div className="relative h-3 rounded-full bg-gradient-to-r from-[#2DB8A6] via-[#E7E4D8] to-[#F59E2B]">
            <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-[#1E293B] shadow" />
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-bold text-[#64748B]">
            <span>Buyer’s market</span><span>Balanced</span><span>Seller’s market</span>
          </div>
        </div>

        {depth === 'short' ? (
          <p className="mt-4 text-sm font-bold text-[#475569]">
            Homes sell in about {currentLocation.medianDaysOnMarket} days · about 1 in 3 have a price cut
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Supply', currentLocation.activeInventory.toLocaleString(), `about ${currentLocation.monthsOfSupply} months' worth`, TrendingUp],
              ['Price', `$${Math.round(currentLocation.medianListingPrice / 1000)}K`, `${currentLocation.listToSaleRatio}% of asking`, TrendingDown],
              ['Speed', `${currentLocation.medianDaysOnMarket} days`, `${Math.round(currentLocation.priceCutPercent)}% have price cuts`, RefreshCw],
            ].map(([label, value, detail, Icon]) => (
              <div key={label as string} className="rounded-xl border border-[#E3ECE7] bg-[#F7FAF8] p-4">
                <p className="text-[10px] font-extrabold uppercase text-[#64748B]">{label as string}</p>
                <div className="mt-1 flex items-center justify-between">
                  <p className="text-2xl font-black text-[#1E293B]">{value as string}</p>
                  <Icon className="h-4 w-4 text-[#0F766E]" />
                </div>
                <p className="mt-1 text-xs text-[#64748B]">{detail as string}</p>
              </div>
            ))}
          </div>
        )}

        {depth !== 'short' && (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-[#FFF8EE] p-4">
              <p className="text-xs font-extrabold text-[#1E293B]">Neighborhoods at a glance</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="mb-1 font-bold text-[#0F766E]">Hottest</p>
                  {hottest.map((sub) => <p key={sub.id} className="py-1 text-[#64748B]">{sub.name} <b>${sub.pricePerSqFt}/sqft</b></p>)}
                </div>
                <div>
                  <p className="mb-1 font-bold text-[#64748B]">Coolest</p>
                  {coolest.map((sub) => <p key={sub.id} className="py-1 text-[#64748B]">{sub.name} <b>${sub.pricePerSqFt}/sqft</b></p>)}
                </div>
              </div>
              <button type="button" onClick={() => onNavigateHousingInventory('local_market')} className="mt-2 text-xs font-bold text-[#0F766E]">Open heat map →</button>
            </div>
            <div className="rounded-xl bg-[#1E293B] p-4 text-white">
              <p className="text-xs font-extrabold">Coming up</p>
              <div className="mt-3 flex items-start gap-3">
                <CalendarDays className="h-5 w-5 text-[#F59E2B]" />
                <div>
                  <p className="text-sm font-bold">Jobs report Friday</p>
                  <p className="mt-1 text-xs text-[#CBD5E1]">Strong hiring can push rates up.</p>
                </div>
              </div>
              {depth === 'dirty' && (
                <div className="mt-3 border-t border-white/10 pt-3 text-xs text-[#CBD5E1]">
                  CPI: cooler inflation could pull rates down · Fed meeting: sets the tone for what comes next
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {depth === 'short' && (
        <section className="flex items-center gap-3 rounded-xl border border-[#DCE9E3] bg-white p-4">
          <CalendarDays className="h-5 w-5 text-[#F59E2B]" />
          <p className="text-sm font-bold text-[#1E293B]">Coming up: Jobs report Friday. <span className="font-normal text-[#64748B]">It could move rates.</span></p>
        </section>
      )}

      {depth === 'dirty' && (
        <section className="grid gap-4 md:grid-cols-3">
          {[
            ['The spread', `${spread} bps`, '253 bps today · 170–190 bps is normal'],
            ['Monthly P&I sensitivity', '~$65', 'For each 0.25% move on a $400K loan'],
            ['Word of the week', 'Mortgage bonds', 'Bundles of home loans that investors buy'],
          ].map(([title, value, detail]) => (
            <div key={title} className="rounded-2xl border border-[#DCE9E3] bg-white p-5">
              <p className="text-xs font-extrabold uppercase text-[#64748B]">{title}</p>
              <p className="mt-2 text-2xl font-black text-[#0F766E]">{value}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{detail}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
