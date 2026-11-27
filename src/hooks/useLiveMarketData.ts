import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ECONOMIC_INDICATORS as initialIndicators,
  HISTORICAL_RATES_VS_TREASURY as initialHistoricalRates,
} from '../data/economicData';
import { LOCATIONS } from '../data/marketsData';
import {
  EconomicIndicator,
  HistoricalPoint,
  HistoricalSeriesMap,
  LiveLocationDemographicUpdate,
  LiveHousingMarketUpdate,
  MarketFeedSources,
  MbbQuote,
  LocationData,
  NewsItem,
  Sp500Quote,
  YieldCurveSnapshot,
} from '../types';

interface ApiLiveSeriesPoint {
  value: number;
  change: number;
  asOf: string;
  source: string;
}

interface ApiMarketDataResponse {
  fetchedAt: string;
  sources: MarketFeedSources;
  yieldCurve: YieldCurveSnapshot;
  mbsEtf?: MbbQuote;
  sp500?: Sp500Quote;
  mortgage30Y?: ApiLiveSeriesPoint;
  mortgage15Y?: ApiLiveSeriesPoint;
  fedFunds?: {
    lower: number;
    upper: number;
    change: number;
    asOf: string;
    source: string;
  };
  coreCpiYoY?: ApiLiveSeriesPoint;
  unemployment?: ApiLiveSeriesPoint;
  gdpGrowth?: ApiLiveSeriesPoint;
  wtiCrude?: ApiLiveSeriesPoint;
  fedMbsHoldingsBillions?: ApiLiveSeriesPoint;
  historicalRatesVsTreasury: HistoricalPoint[];
  historicalSeries?: HistoricalSeriesMap;
  newsFeed?: NewsItem[];
  housingMarkets?: Record<string, LiveHousingMarketUpdate>;
  locationDemographics?: Record<string, LiveLocationDemographicUpdate>;
}

export interface LiveMarketState {
  locations: LocationData[];
  indicators: EconomicIndicator[];
  yieldCurve: YieldCurveSnapshot;
  historicalRates: HistoricalPoint[];
  historicalSeries: HistoricalSeriesMap;
  sources: MarketFeedSources;
  mbsEtf?: MbbQuote;
  sp500?: Sp500Quote;
  newsFeed: NewsItem[];
  current30YearRate: number;
  current15YearRate: number;
  current10YearTreasury: number;
  current30YearTreasury: number;
  current5YearTreasury: number;
  current2YearTreasury: number;
  currentMbsPrice: number;
  currentUnemployment: number;
  currentGdpGrowth: number;
  fedMbsHoldingsBillions?: ApiLiveSeriesPoint;
  lastUpdated: Date;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
  refreshNow: () => Promise<void>;
}

const DEFAULT_YIELD_CURVE: YieldCurveSnapshot = {
  asOf: 'Baseline',
  y2: { value: 4.63, change: -0.13 },
  y5: { value: 4.71, change: -0.15 },
  y10: { value: 4.92, change: -0.12 },
  y30: { value: 5.31, change: -0.09 },
};

const DEFAULT_SOURCES: MarketFeedSources = {
  treasury: {
    status: 'fallback',
    provider: 'U.S. Department of the Treasury',
    asOf: 'Loading...',
  },
  pmms: {
    status: 'fallback',
    provider: 'Freddie Mac Primary Mortgage Market Survey',
  },
  mbs: {
    status: 'fallback',
    provider: 'iShares MBS ETF (MBB)',
  },
  sp500: {
    status: 'fallback',
    provider: 'S&P 500 Index (^GSPC)',
  },
  news: {
    status: 'fallback',
    provider: 'Yahoo Finance & Federal Reserve RSS',
    count: 0,
  },
  census: {
    status: 'unconfigured',
    provider: 'U.S. Census Bureau American Community Survey 1-Year Estimates',
    locationCount: 0,
    message: 'Set CENSUS_API_KEY to enable live rent and income estimates',
  },
  fred: {
    status: 'unconfigured',
    provider: 'Federal Reserve Economic Data (FRED)',
  },
};

const DEFAULT_HISTORICAL_SERIES: HistoricalSeriesMap = {
  mortgage30y: [],
  mbsEtf: [],
  sp500: [],
  treasury: [],
  macro: [],
};

function formatSigned(num: number, decimals = 2, suffix = '%', prefix = ''): string {
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}${prefix}${Math.abs(num).toFixed(decimals)}${suffix}`;
}

export function useLiveMarketData(): LiveMarketState {
  const [indicators, setIndicators] = useState<EconomicIndicator[]>(initialIndicators);
  const [yieldCurve, setYieldCurve] = useState<YieldCurveSnapshot>(DEFAULT_YIELD_CURVE);
  const [historicalRates, setHistoricalRates] =
    useState<HistoricalPoint[]>(initialHistoricalRates);
  const [historicalSeries, setHistoricalSeries] =
    useState<HistoricalSeriesMap>(DEFAULT_HISTORICAL_SERIES);
  const [sources, setSources] = useState<MarketFeedSources>(DEFAULT_SOURCES);
  const [housingMarkets, setHousingMarkets] = useState<
    Record<string, LiveHousingMarketUpdate>
  >({});
  const [locationDemographics, setLocationDemographics] = useState<
    Record<string, LiveLocationDemographicUpdate>
  >({});
  const [mbsEtf, setMbsEtf] = useState<MbbQuote | undefined>(undefined);
  const [sp500, setSp500] = useState<Sp500Quote | undefined>(undefined);
  const [gdpGrowth, setGdpGrowth] = useState<ApiLiveSeriesPoint | undefined>(undefined);
  const [newsFeed, setNewsFeed] = useState<NewsItem[]>([]);
  const [fedMbsHoldingsBillions, setFedMbsHoldingsBillions] = useState<
    ApiLiveSeriesPoint | undefined
  >(undefined);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchMarketData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    }
    setErrorMessage(null);

    try {
      const endpoint = forceRefresh ? '/api/market-data?refresh=1' : '/api/market-data';
      const resp = await fetch(endpoint);
      if (!resp.ok) {
        throw new Error(`Server returned ${resp.status}`);
      }
      const data = (await resp.json()) as ApiMarketDataResponse;

      setSources(data.sources);
      setHousingMarkets(data.housingMarkets ?? {});
      setLocationDemographics(data.locationDemographics ?? {});
      setYieldCurve(data.yieldCurve);
      setMbsEtf(data.mbsEtf);
      setSp500(data.sp500);
      setGdpGrowth(data.gdpGrowth);
      setFedMbsHoldingsBillions(data.fedMbsHoldingsBillions);
      if (data.historicalRatesVsTreasury && data.historicalRatesVsTreasury.length > 0) {
        setHistoricalRates(data.historicalRatesVsTreasury);
      }
      if (data.historicalSeries) {
        setHistoricalSeries(data.historicalSeries);
      }
      if (data.newsFeed) {
        setNewsFeed(data.newsFeed);
      }

      const treasuryIsLive = data.sources.treasury.status === 'live';

      setIndicators(() => {
        const updatedBase: EconomicIndicator[] = initialIndicators.map((ind) => {
          if (ind.id === 'treasury-10y') {
            return {
              ...ind,
              value: `${data.yieldCurve.y10.value.toFixed(2)}%`,
              numericValue: data.yieldCurve.y10.value,
              change: formatSigned(data.yieldCurve.y10.change, 2, '%'),
              isPositive: data.yieldCurve.y10.change <= 0,
              frequency: 'Daily Treasury.gov',
              source: 'U.S. Treasury Par Yield Curve',
              asOf: data.yieldCurve.asOf,
              isLive: treasuryIsLive,
            };
          }

          if (ind.id === 'treasury-5y') {
            return {
              ...ind,
              value: `${data.yieldCurve.y5.value.toFixed(2)}%`,
              numericValue: data.yieldCurve.y5.value,
              change: formatSigned(data.yieldCurve.y5.change, 2, '%'),
              isPositive: data.yieldCurve.y5.change <= 0,
              frequency: 'Daily Treasury.gov',
              source: 'U.S. Treasury Par Yield Curve',
              asOf: data.yieldCurve.asOf,
              isLive: treasuryIsLive,
            };
          }

          if (ind.id === 'mbs-umbs' && data.mbsEtf) {
            return {
              ...ind,
              name: 'iShares MBS ETF (MBB Proxy)',
              shortName: 'MBS (MBB)',
              value: `$${data.mbsEtf.price.toFixed(2)}`,
              numericValue: data.mbsEtf.price,
              change: formatSigned(data.mbsEtf.change, 2, '', '$'),
              isPositive: data.mbsEtf.change >= 0,
              frequency: 'Intraday ETF (MBB)',
              description:
                'Publicly traded iShares MBS ETF tracking investment-grade U.S. agency mortgage-backed securities (proxy for TBA MBS pricing).',
              source: data.mbsEtf.source,
              asOf: data.mbsEtf.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'rate-30y' && data.mortgage30Y) {
            return {
              ...ind,
              value: `${data.mortgage30Y.value.toFixed(2)}%`,
              numericValue: data.mortgage30Y.value,
              change: formatSigned(data.mortgage30Y.change, 2, '%'),
              isPositive: data.mortgage30Y.change <= 0,
              frequency: data.mortgage30Y.source.includes('FRED')
                ? 'Weekly (FRED PMMS)'
                : 'Weekly (Freddie Mac)',
              source: data.mortgage30Y.source,
              asOf: data.mortgage30Y.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'rate-15y' && data.mortgage15Y) {
            return {
              ...ind,
              value: `${data.mortgage15Y.value.toFixed(2)}%`,
              numericValue: data.mortgage15Y.value,
              change: formatSigned(data.mortgage15Y.change, 2, '%'),
              isPositive: data.mortgage15Y.change <= 0,
              frequency: data.mortgage15Y.source.includes('FRED')
                ? 'Weekly (FRED PMMS)'
                : 'Weekly (Freddie Mac)',
              source: data.mortgage15Y.source,
              asOf: data.mortgage15Y.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'fed-funds' && data.fedFunds) {
            const midpoint = (data.fedFunds.lower + data.fedFunds.upper) / 2;
            return {
              ...ind,
              value: `${data.fedFunds.lower.toFixed(2)}% – ${data.fedFunds.upper.toFixed(2)}%`,
              numericValue: midpoint,
              change: formatSigned(data.fedFunds.change, 2, '%'),
              isPositive: data.fedFunds.change <= 0,
              frequency: 'FOMC Target (FRED)',
              source: data.fedFunds.source,
              asOf: data.fedFunds.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'inflation-cpi' && data.coreCpiYoY) {
            return {
              ...ind,
              value: `${data.coreCpiYoY.value.toFixed(1)}%`,
              numericValue: data.coreCpiYoY.value,
              change: formatSigned(data.coreCpiYoY.change, 1, '%'),
              isPositive: data.coreCpiYoY.change <= 0,
              frequency: 'Monthly (FRED BLS)',
              source: data.coreCpiYoY.source,
              asOf: data.coreCpiYoY.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'unemployment' && data.unemployment) {
            return {
              ...ind,
              value: `${data.unemployment.value.toFixed(1)}%`,
              numericValue: data.unemployment.value,
              change: formatSigned(data.unemployment.change, 1, '%'),
              isPositive: data.unemployment.change <= 0,
              frequency: 'Monthly (FRED BLS)',
              source: data.unemployment.source,
              asOf: data.unemployment.asOf,
              isLive: true,
            };
          }

          if (ind.id === 'oil-wti' && data.wtiCrude) {
            return {
              ...ind,
              value: `$${data.wtiCrude.value.toFixed(2)}`,
              numericValue: data.wtiCrude.value,
              change: formatSigned(data.wtiCrude.change, 2, '', '$'),
              isPositive: data.wtiCrude.change <= 0,
              frequency: 'Daily (FRED EIA)',
              source: data.wtiCrude.source,
              asOf: data.wtiCrude.asOf,
              isLive: true,
            };
          }

          return {
            ...ind,
            source:
              ind.id === 'mbs-umbs'
                ? 'Reference Benchmark (OTC Proprietary)'
                : 'Baseline Reference',
            isLive: false,
          };
        });

        const extraIndicators: EconomicIndicator[] = [];
        if (data.sp500) {
          extraIndicators.push({
            id: 'sp500-index',
            name: 'S&P 500 Equity Index (^GSPC)',
            shortName: 'S&P 500',
            value: data.sp500.price.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }),
            numericValue: data.sp500.price,
            change: formatSigned(data.sp500.changePercent, 2, '%'),
            isPositive: data.sp500.change >= 0,
            category: 'Bonds',
            frequency: 'Intraday Index',
            description:
              'Benchmark U.S. equity index reflecting broad corporate growth and investor risk appetite.',
            whyItMatters:
              'Sharp equity sell-offs often trigger a "flight to safety" into Treasury and MBS bonds, pushing mortgage rates lower.',
            impactOnBuyers:
              'Monitor risk-on vs. risk-off capital rotation alongside 10-Year Treasury yields.',
            source: data.sp500.source,
            asOf: data.sp500.asOf,
            isLive: true,
          });
        }

        // Insert S&P 500 right after MBS for quick visibility in the ticker
        const mbsIdx = updatedBase.findIndex((i) => i.id === 'mbs-umbs');
        if (extraIndicators.length > 0 && mbsIdx !== -1) {
          updatedBase.splice(mbsIdx + 1, 0, ...extraIndicators);
        }

        return updatedBase;
      });

      setLastUpdated(new Date(data.fetchedAt));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to fetch market feeds');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketData(false);
    const timer = setInterval(() => {
      fetchMarketData(false);
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [fetchMarketData]);

  const current30Year = indicators.find((i) => i.id === 'rate-30y')?.numericValue || 6.84;
  const current15Year = indicators.find((i) => i.id === 'rate-15y')?.numericValue || 6.12;
  const current10Y = indicators.find((i) => i.id === 'treasury-10y')?.numericValue || 4.92;
  const current5Y = indicators.find((i) => i.id === 'treasury-5y')?.numericValue || 4.71;
  const currentMbs = indicators.find((i) => i.id === 'mbs-umbs')?.numericValue || 91.52;
  const currentUnemployment =
    indicators.find((i) => i.id === 'unemployment')?.numericValue || 4.1;
  const currentGdpGrowth = gdpGrowth?.value ?? 2.8;
  const locations = useMemo(
    () =>
      LOCATIONS.map((location) => {
        const live = housingMarkets[location.id];
        const demographics = locationDemographics[location.id];
        if (!live && !demographics) return location;
        const historicalPrices = live?.historicalPrices?.length
          ? live.historicalPrices
          : location.historicalPrices;
        let appreciationAssumption: number | undefined;
        if (historicalPrices.length >= 2) {
          const oldest = historicalPrices[0];
          const newest = historicalPrices[historicalPrices.length - 1];
          if (oldest.value > 0 && newest.value > 0) {
            const observationCount = historicalPrices.length - 1;
            const years = observationCount / 12;
            if (years > 0) {
              const annualized =
                (Math.pow(newest.value / oldest.value, 1 / years) - 1) * 100;
              appreciationAssumption = Number(
                Math.min(8, Math.max(0, annualized)).toFixed(1)
              );
            }
          }
        }
        const rentInflationAssumption =
          demographics?.medianGrossRentYoY !== undefined
            ? Number(
                Math.min(8, Math.max(0, demographics.medianGrossRentYoY)).toFixed(1)
              )
            : undefined;

        return {
          ...location,
          ...(live
            ? {
                tagline: `${live.cbsaTitle} currently shows ${live.activeInventory.toLocaleString()} active listings, ${live.monthsOfSupply.toFixed(1)} months of supply, and ${live.medianDaysOnMarket} median days on market based on the latest Realtor.com release.`,
                marketType: live.marketType,
                medianListingPrice: live.medianListingPrice,
                medianListingPriceYoY: live.medianListingPriceYoY,
                pricePerSqFt: live.pricePerSqFt || location.pricePerSqFt,
                pricePerSqFtYoY: live.pricePerSqFtYoY,
                activeInventory: live.activeInventory,
                activeInventoryYoY: live.activeInventoryYoY,
                newListingCount: live.newListingCount,
                pendingSalesCount: live.pendingSalesCount,
                monthsOfSupply: live.monthsOfSupply,
                medianDaysOnMarket: live.medianDaysOnMarket,
                medianDaysOnMarketYoY: live.medianDaysOnMarketYoY,
                priceCutPercent: live.priceCutPercent,
                historicalInventory:
                  live.historicalInventory.length > 0
                    ? live.historicalInventory
                    : location.historicalInventory,
                historicalPrices:
                  live.historicalPrices.length > 0
                    ? live.historicalPrices
                    : location.historicalPrices,
                historicalDaysOnMarket:
                  live.historicalDaysOnMarket.length > 0
                    ? live.historicalDaysOnMarket
                    : location.historicalDaysOnMarket,
                isLive: true,
                liveAsOf: live.monthDate,
                liveProvider: sources.housing?.provider,
                cbsaTitle: live.cbsaTitle,
              }
            : {}),
          ...(demographics?.medianGrossRent !== undefined
            ? { medianGrossRent: demographics.medianGrossRent }
            : {}),
          ...(demographics?.medianGrossRentYoY !== undefined
            ? { medianGrossRentYoY: demographics.medianGrossRentYoY }
            : {}),
          ...(demographics?.medianHouseholdIncome !== undefined
            ? { medianHouseholdIncome: demographics.medianHouseholdIncome }
            : {}),
          ...(demographics?.propertyTaxRate !== undefined
            ? { propertyTaxRate: demographics.propertyTaxRate }
            : {}),
          ...(demographics
            ? {
                demographicsAsOf: sources.census.asOf,
                demographicsProvider: sources.census.provider,
              }
            : {}),
          ...(appreciationAssumption !== undefined
            ? { appreciationAssumption }
            : {}),
          ...(rentInflationAssumption !== undefined
            ? { rentInflationAssumption }
            : {}),
          ...(
            appreciationAssumption !== undefined ||
            rentInflationAssumption !== undefined
              ? {
                  calculatorAssumptionsAsOf:
                    live?.monthDate || sources.census.asOf,
                  calculatorAssumptionsProvider:
                    [
                      appreciationAssumption !== undefined
                        ? 'Realtor.com monthly median price history'
                        : '',
                      rentInflationAssumption !== undefined
                        ? 'Census ACS 1-Year median gross rent'
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' + '),
                }
              : {}
          ),
        };
      }),
    [housingMarkets, locationDemographics, sources.housing?.provider, sources.census]
  );

  return {
    locations,
    indicators,
    yieldCurve,
    historicalRates,
    historicalSeries,
    sources,
    mbsEtf,
    sp500,
    newsFeed,
    current30YearRate: current30Year,
    current15YearRate: current15Year,
    current10YearTreasury: current10Y,
    current30YearTreasury: yieldCurve.y30.value,
    current5YearTreasury: current5Y,
    current2YearTreasury: yieldCurve.y2.value,
    currentMbsPrice: currentMbs,
    currentUnemployment,
    currentGdpGrowth,
    fedMbsHoldingsBillions,
    lastUpdated,
    isLoading,
    isRefreshing,
    errorMessage,
    refreshNow: () => fetchMarketData(true),
  };
}
