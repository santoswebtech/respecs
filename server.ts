import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { refreshOfficialDataSources } from './scripts/official-data-refresh';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Cache TTL: 5 minutes (intraday MBB & S&P 500 updates); manual refresh cooldown: 10 seconds
const CACHE_TTL_MS = 5 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 10 * 1000;

interface TreasuryRow {
  date: string; // MM/DD/YYYY
  isoDate: string; // YYYY-MM-DD
  y2: number;
  y5: number;
  y10: number;
  y30: number;
}

interface FredObservation {
  date: string;
  value: number;
}

interface PmmsRow {
  date: string;
  isoDate: string;
  pmms30: number;
  pmms15?: number;
}

export interface MbbQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  dayHigh?: number;
  dayLow?: number;
  asOf: string;
  marketTimeIso: string;
  source: string;
}

export interface Sp500Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  dayHigh?: number;
  dayLow?: number;
  asOf: string;
  marketTimeIso: string;
  source: string;
}

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  isoDate: string;
}

export interface LiveSeriesPoint {
  value: number;
  change: number;
  asOf: string;
  source: string;
}

export interface TimeSeriesPoint {
  isoDate: string;
  value: number;
  secondaryValue?: number;
}

export interface HistoricalSeriesMap {
  mortgage30y: TimeSeriesPoint[];
  mbsEtf: TimeSeriesPoint[];
  sp500: TimeSeriesPoint[];
  treasury: TimeSeriesPoint[];
  macro: TimeSeriesPoint[];
}

export interface LiveHousingMarketUpdate {
  locationId: string;
  cbsaCode?: string;
  cbsaTitle: string;
  monthDate: string; // YYYY-MM
  marketType: 'Seller Market' | 'Balanced Market' | 'Strong Buyer Market';
  medianListingPrice: number;
  medianListingPriceYoY: number;
  pricePerSqFt: number;
  pricePerSqFtYoY: number;
  activeInventory: number;
  activeInventoryYoY: number;
  newListingCount: number;
  pendingSalesCount: number;
  monthsOfSupply: number;
  medianDaysOnMarket: number;
  medianDaysOnMarketYoY: number;
  priceCutPercent: number;
  historicalInventory: Array<{ date: string; value: number; secondaryValue?: number }>;
  historicalPrices: Array<{ date: string; value: number; secondaryValue?: number }>;
  historicalDaysOnMarket: Array<{ date: string; value: number }>;
}

export interface LiveLocationDemographicUpdate {
  medianGrossRent?: number;
  medianGrossRentYoY?: number;
  medianHouseholdIncome?: number;
  propertyTaxRate?: number;
}

export interface MarketDataPayload {
  fetchedAt: string;
  sources: {
    treasury: {
      status: 'live' | 'fallback';
      provider: string;
      asOf: string;
      error?: string;
    };
    pmms: {
      status: 'live' | 'fallback';
      provider: string;
      asOf?: string;
      error?: string;
    };
    mbs: {
      status: 'live' | 'fallback';
      provider: string;
      asOf?: string;
      error?: string;
    };
    sp500: {
      status: 'live' | 'fallback';
      provider: string;
      asOf?: string;
      error?: string;
    };
    news: {
      status: 'live' | 'fallback';
      provider: string;
      count: number;
    };
    housing: {
      status: 'live' | 'fallback';
      provider: string;
      asOf?: string;
      metroCount: number;
      error?: string;
    };
    census: {
      status: 'live' | 'unconfigured' | 'error';
      provider: string;
      asOf?: string;
      locationCount: number;
      message?: string;
    };
    fred: {
      status: 'live' | 'unconfigured' | 'error';
      provider: string;
      asOf?: string;
      message?: string;
    };
  };
  yieldCurve: {
    asOf: string;
    y2: { value: number; change: number };
    y5: { value: number; change: number };
    y10: { value: number; change: number };
    y30: { value: number; change: number };
  };
  mbsEtf?: MbbQuote;
  sp500?: Sp500Quote;
  mortgage30Y?: LiveSeriesPoint;
  mortgage15Y?: LiveSeriesPoint;
  fedFunds?: {
    lower: number;
    upper: number;
    change: number;
    asOf: string;
    source: string;
  };
  coreCpiYoY?: LiveSeriesPoint;
  unemployment?: LiveSeriesPoint;
  gdpGrowth?: LiveSeriesPoint;
  wtiCrude?: LiveSeriesPoint;
  fedMbsHoldingsBillions?: LiveSeriesPoint;
  historicalRatesVsTreasury: Array<{
    date: string;
    value: number;
    secondaryValue?: number;
  }>;
  historicalSeries: HistoricalSeriesMap;
  newsFeed: NewsItem[];
  housingMarkets: Record<string, LiveHousingMarketUpdate>;
  locationDemographics: Record<string, LiveLocationDemographicUpdate>;
}

let cachedPayload: MarketDataPayload | null = null;
let cacheTimestamp = 0;
let lastForcedRefresh = 0;
let officialDataRefreshPromise: Promise<unknown> | null = null;

async function refreshOfficialDataSafely() {
  if (officialDataRefreshPromise) return officialDataRefreshPromise;
  officialDataRefreshPromise = refreshOfficialDataSources().finally(() => {
    officialDataRefreshPromise = null;
  });
  return officialDataRefreshPromise;
}

// Realtor.com public monthly housing data cache (6 hours for 33MB history stream)
const HOUSING_HISTORY_TTL_MS = 6 * 60 * 60 * 1000;
let cachedHousingHistory: {
  byLocId: Record<
    string,
    {
      historicalInventory: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalPrices: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalDaysOnMarket: Array<{ date: string; value: number }>;
    }
  >;
  timestamp: number;
} | null = null;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function toIsoDate(mmddyyyy: string): string {
  const parts = mmddyyyy.split('/');
  if (parts.length !== 3) return mmddyyyy;
  const [m, d, y] = parts;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function formatMonthLabel(isoDate: string): string {
  const [y, m] = isoDate.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthName = months[Number(m) - 1] || m;
  return `${monthName} ${y.slice(2)}`;
}

async function fetchTreasuryYearCsv(year: number): Promise<TreasuryRow[]> {
  const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${year}&page&_format=csv`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'RealtySpecs/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`Treasury.gov HTTP ${resp.status}`);
  }
  const csvText = await resp.text();
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const idxDate = headers.indexOf('Date');
  const idx2Y = headers.indexOf('2 Yr');
  const idx5Y = headers.indexOf('5 Yr');
  const idx10Y = headers.indexOf('10 Yr');
  const idx30Y = headers.indexOf('30 Yr');

  if (idxDate === -1 || idx10Y === -1) {
    throw new Error('Unexpected Treasury CSV headers');
  }

  const rows: TreasuryRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const dateStr = cols[idxDate];
    const y2 = Number.parseFloat(cols[idx2Y]);
    const y5 = Number.parseFloat(cols[idx5Y]);
    const y10 = Number.parseFloat(cols[idx10Y]);
    const y30 = Number.parseFloat(cols[idx30Y]);

    if (dateStr && !Number.isNaN(y10) && !Number.isNaN(y5)) {
      rows.push({
        date: dateStr,
        isoDate: toIsoDate(dateStr),
        y2: Number.isNaN(y2) ? y5 : y2,
        y5,
        y10,
        y30: Number.isNaN(y30) ? y10 : y30,
      });
    }
  }
  rows.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  return rows;
}

async function fetchFreddieMacPmms(): Promise<PmmsRow[]> {
  const url = 'https://www.freddiemac.com/pmms/docs/PMMS_history.csv';
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'RealtySpecs/1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) {
    throw new Error(`Freddie Mac PMMS HTTP ${resp.status}`);
  }
  const csvText = await resp.text();
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const idxDate = headers.indexOf('date');
  const idx30 = headers.indexOf('pmms30');
  const idx15 = headers.indexOf('pmms15');

  if (idxDate === -1 || idx30 === -1) {
    throw new Error('Unexpected Freddie Mac PMMS CSV headers');
  }

  // Trailing ~265 rows (~5 years of weekly PMMS surveys)
  const startIdx = Math.max(1, lines.length - 265);
  const rows: PmmsRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const dateStr = cols[idxDate];
    const pmms30 = Number.parseFloat(cols[idx30]);
    const pmms15Raw = idx15 !== -1 ? Number.parseFloat(cols[idx15]) : Number.NaN;

    if (dateStr && !Number.isNaN(pmms30)) {
      rows.push({
        date: dateStr,
        isoDate: toIsoDate(dateStr),
        pmms30,
        pmms15: Number.isNaN(pmms15Raw) ? undefined : pmms15Raw,
      });
    }
  }

  rows.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  return rows;
}

const YAHOO_ENDPOINTS: Record<'MBB' | '^GSPC', string> = {
  MBB: 'https://query1.finance.yahoo.com/v8/finance/chart/MBB?interval=1d&range=5y',
  '^GSPC': 'https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=5y',
};

async function fetchYahooQuoteAndHistory(symbolKey: 'MBB' | '^GSPC'): Promise<{
  quote: MbbQuote;
  history: TimeSeriesPoint[];
}> {
  const url = YAHOO_ENDPOINTS[symbolKey];
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(9000),
  });
  if (!resp.ok) {
    throw new Error(`${symbolKey} HTTP ${resp.status}`);
  }
  const json = (await resp.json()) as {
    chart?: {
      result?: Array<{
        meta?: {
          symbol?: string;
          regularMarketPrice?: number;
          fulldayChange?: number;
          fulldayChangePercent?: number;
          regularMarketDayHigh?: number;
          regularMarketDayLow?: number;
          regularMarketTime?: number;
          fullExchangeName?: string;
        };
        timestamp?: number[];
        indicators?: {
          quote?: Array<{
            close?: Array<number | null>;
          }>;
        };
      }>;
    };
  };

  const result = json.chart?.result?.[0];
  const meta = result?.meta;
  const price = meta?.regularMarketPrice;
  if (typeof price !== 'number' || Number.isNaN(price)) {
    throw new Error(`${symbolKey} price unavailable`);
  }

  const timestamps = result?.timestamp || [];
  const rawCloses = result?.indicators?.quote?.[0]?.close || [];
  const history: TimeSeriesPoint[] = [];

  for (let i = 0; i < timestamps.length; i++) {
    const ts = timestamps[i];
    const closeVal = rawCloses[i];
    if (typeof ts === 'number' && typeof closeVal === 'number' && !Number.isNaN(closeVal)) {
      history.push({
        isoDate: new Date(ts * 1000).toISOString().slice(0, 10),
        value: Number(closeVal.toFixed(2)),
      });
    }
  }

  const prevClose = history.length >= 2 ? history[history.length - 2].value : price;

  const change =
    typeof meta?.fulldayChange === 'number' && !Number.isNaN(meta.fulldayChange)
      ? meta.fulldayChange
      : price - prevClose;
  const changePercent =
    typeof meta?.fulldayChangePercent === 'number' && !Number.isNaN(meta.fulldayChangePercent)
      ? meta.fulldayChangePercent
      : prevClose > 0
      ? (change / prevClose) * 100
      : 0;

  const marketTimeMs =
    typeof meta?.regularMarketTime === 'number'
      ? meta.regularMarketTime * 1000
      : Date.now();
  const marketTimeIso = new Date(marketTimeMs).toISOString();

  const sourceLabel =
    symbolKey === 'MBB'
      ? `${meta?.fullExchangeName || 'NasdaqGM'} (MBB ETF)`
      : 'S&P Dow Jones Indices (^GSPC)';

  return {
    quote: {
      symbol: meta?.symbol || symbolKey,
      price: Number(price.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      dayHigh:
        typeof meta?.regularMarketDayHigh === 'number'
          ? Number(meta.regularMarketDayHigh.toFixed(2))
          : undefined,
      dayLow:
        typeof meta?.regularMarketDayLow === 'number'
          ? Number(meta.regularMarketDayLow.toFixed(2))
          : undefined,
      asOf: marketTimeIso.slice(0, 10),
      marketTimeIso,
      source: sourceLabel,
    },
    history,
  };
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpsUrl(rawUrl: string): string {
  const cleaned = decodeXmlEntities(rawUrl);
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore malformed URLs
  }
  return '';
}

function parseRssItems(xml: string, sourceName: string, limit = 8): NewsItem[] {
  const items: NewsItem[] = [];
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  let idx = 0;
  for (const match of itemMatches) {
    if (idx >= limit) break;
    const block = match[1];
    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
    const link = linkMatch ? sanitizeHttpsUrl(linkMatch[1]) : '';
    const pubRaw = dateMatch ? decodeXmlEntities(dateMatch[1]) : '';
    const parsedDate = pubRaw ? new Date(pubRaw) : new Date();
    const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

    if (title && link) {
      items.push({
        id: `${sourceName.toLowerCase().replace(/\s+/g, '-')}-${idx}`,
        title,
        link,
        source: sourceName,
        publishedAt: validDate.toISOString(),
        isoDate: validDate.toISOString().slice(0, 10),
      });
      idx++;
    }
  }
  return items;
}

async function fetchLiveNews(): Promise<{ items: NewsItem[]; isLive: boolean }> {
  const feeds = [
    {
      url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5ETNX,MBB,SPY&region=US&lang=en-US',
      source: 'Markets & Bonds',
    },
    {
      url: 'https://www.federalreserve.gov/feeds/press_all.xml',
      source: 'Federal Reserve',
    },
  ];

  const results = await Promise.allSettled(
    feeds.map(async (f) => {
      const resp = await fetch(f.url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`RSS HTTP ${resp.status}`);
      const xml = await resp.text();
      return parseRssItems(xml, f.source, 6);
    })
  );

  const merged: NewsItem[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      merged.push(...r.value);
    }
  }

  merged.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  if (merged.length > 0) {
    return { items: merged.slice(0, 12), isLive: true };
  }

  return {
    isLive: false,
    items: [
      {
        id: 'fallback-1',
        title: 'U.S. Treasury 10-Year and 30-Year par yields tracked daily from Treasury.gov',
        link: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates',
        source: 'U.S. Treasury',
        publishedAt: new Date().toISOString(),
        isoDate: new Date().toISOString().slice(0, 10),
      },
      {
        id: 'fallback-2',
        title: 'Freddie Mac Primary Mortgage Market Survey updates national 30-year & 15-year averages weekly',
        link: 'https://www.freddiemac.com/pmms',
        source: 'Freddie Mac',
        publishedAt: new Date().toISOString(),
        isoDate: new Date().toISOString().slice(0, 10),
      },
    ],
  };
}

const ALLOWED_FRED_SERIES = new Set([
  'MORTGAGE30US',
  'MORTGAGE15US',
  'DFEDTARU',
  'DFEDTARL',
  'CPILFESL',
  'UNRATE',
  'A191RL1Q225SBEA',
  'DCOILWTICO',
  'WSHOMCB',
]);

async function fetchFredSeries(
  seriesId: string,
  apiKey: string,
  limit = 60
): Promise<FredObservation[]> {
  if (!ALLOWED_FRED_SERIES.has(seriesId)) {
    throw new Error(`Unsupported FRED series: ${seriesId}`);
  }
  const params = new URLSearchParams({
    series_id: seriesId,
    api_key: apiKey,
    file_type: 'json',
    sort_order: 'desc',
    limit: String(limit),
  });
  const url = `https://api.stlouisfed.org/fred/series/observations?${params.toString()}`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'RealtySpecs/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`FRED ${seriesId} HTTP ${resp.status}`);
  }
  const json = (await resp.json()) as {
    observations?: Array<{ date: string; value: string }>;
  };
  return (json.observations || [])
    .map((obs) => ({
      date: obs.date,
      value: Number.parseFloat(obs.value),
    }))
    .filter((obs) => !Number.isNaN(obs.value));
}

// Baseline 5-year quarterly macro reference series (Unemployment Rate & Real GDP Growth %)
// Automatically replaced by live FRED UNRATE & A191RL1Q225SBEA observations when FRED_API_KEY is set.
const BASELINE_MACRO_SERIES: TimeSeriesPoint[] = [
  { isoDate: '2022-03-31', value: 3.6, secondaryValue: -1.0 },
  { isoDate: '2022-06-30', value: 3.6, secondaryValue: 0.3 },
  { isoDate: '2022-09-30', value: 3.5, secondaryValue: 2.7 },
  { isoDate: '2022-12-31', value: 3.5, secondaryValue: 3.4 },
  { isoDate: '2023-03-31', value: 3.5, secondaryValue: 2.8 },
  { isoDate: '2023-06-30', value: 3.6, secondaryValue: 2.4 },
  { isoDate: '2023-09-30', value: 3.8, secondaryValue: 4.4 },
  { isoDate: '2023-12-31', value: 3.7, secondaryValue: 3.2 },
  { isoDate: '2024-03-31', value: 3.8, secondaryValue: 1.6 },
  { isoDate: '2024-06-30', value: 4.1, secondaryValue: 3.0 },
  { isoDate: '2024-09-30', value: 4.1, secondaryValue: 2.8 },
  { isoDate: '2024-12-31', value: 4.1, secondaryValue: 2.5 },
  { isoDate: '2025-03-31', value: 4.2, secondaryValue: 2.2 },
  { isoDate: '2025-06-30', value: 4.2, secondaryValue: 2.4 },
  { isoDate: '2025-09-30', value: 4.1, secondaryValue: 2.7 },
  { isoDate: '2025-12-31', value: 4.1, secondaryValue: 2.6 },
  { isoDate: '2026-03-31', value: 4.1, secondaryValue: 2.5 },
  { isoDate: '2026-06-30', value: 4.2, secondaryValue: 2.7 },
  { isoDate: '2026-09-30', value: 4.1, secondaryValue: 2.8 },
];

// Hardcoded allowlisted Realtor.com Economic Research public S3 CSV endpoints
const REALTOR_METRO_CURRENT_URL =
  'https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Metro.csv';
const REALTOR_COUNTRY_CURRENT_URL =
  'https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Country.csv';
const REALTOR_METRO_HISTORY_URL =
  'https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Metro_History.csv';
const REALTOR_COUNTRY_HISTORY_URL =
  'https://econdata.s3-us-west-2.amazonaws.com/Reports/Core/RDC_Inventory_Core_Metrics_Country_History.csv';

const METRO_CBSA_MAP: Record<string, string> = {
  'las-vegas-nv': '29820',
  'austin-tx': '12420',
  'seattle-wa': '42660',
  'miami-fl': '33100',
  'phoenix-az': '38060',
  'denver-co': '19740',
  'atlanta-ga': '12060',
  'san-diego-ca': '41740',
};

const CENSUS_CBSA_GEOGRAPHY =
  'metropolitan statistical area/micropolitan statistical area';
const CENSUS_US_GEOGRAPHY = 'us';
const CENSUS_PROVIDER = 'U.S. Census Bureau American Community Survey 1-Year Estimates';
const CENSUS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let cachedCensusResult: CensusLocationDemographicsResult | null = null;
let cachedCensusTimestamp = 0;

const CBSA_TO_LOCATION_ID = new Map<string, string>(
  Object.entries(METRO_CBSA_MAP).map(([locId, cbsa]) => [cbsa, locId])
);

interface CensusAcsEstimate {
  medianGrossRent?: number;
  medianHouseholdIncome?: number;
  propertyTaxRate?: number;
}

interface CensusLocationDemographicsResult {
  locations: Record<string, LiveLocationDemographicUpdate>;
  status: 'live' | 'unconfigured' | 'error';
  asOf?: string;
  locationCount: number;
  message?: string;
}

interface CensusAcsYearEstimates {
  metros: Map<string, CensusAcsEstimate>;
  national?: CensusAcsEstimate;
}

async function fetchCensusAcsGeographyYear(
  year: number,
  apiKey: string,
  geography: string,
  geographyFilter: string,
  supportedCodes: Set<string>
): Promise<Map<string, CensusAcsEstimate>> {
  const params = new URLSearchParams({
    get: 'NAME,B25064_001E,B19013_001E,B25103_001E,B25077_001E',
    for: `${geography}:${geographyFilter}`,
    key: apiKey,
  });
  let response: Response;

  try {
    response = await fetch(`https://api.census.gov/data/${year}/acs/acs1?${params}`, {
      headers: { 'User-Agent': 'RealtySpecs/1.0' },
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error('Unable to reach the Census ACS API');
  }

  if (!response.ok) {
    throw new Error(`Census ACS API returned HTTP ${response.status}`);
  }

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Census ACS API returned an unexpected response; check CENSUS_API_KEY');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Census ACS API returned invalid JSON');
  }

  if (!Array.isArray(payload) || payload.length < 2 || !Array.isArray(payload[0])) {
    throw new Error('Census ACS API returned an unexpected response format');
  }

  const headers = payload[0] as string[];
  const geographyIndex = headers.indexOf(geography);
  const rentIndex = headers.indexOf('B25064_001E');
  const incomeIndex = headers.indexOf('B19013_001E');
  const annualTaxIndex = headers.indexOf('B25103_001E');
  const medianValueIndex = headers.indexOf('B25077_001E');
  if (
    geographyIndex === -1 ||
    rentIndex === -1 ||
    incomeIndex === -1 ||
    annualTaxIndex === -1 ||
    medianValueIndex === -1
  ) {
    throw new Error('Census ACS response is missing required estimate columns');
  }

  const estimates = new Map<string, CensusAcsEstimate>();

  for (const rowValue of payload.slice(1)) {
    if (!Array.isArray(rowValue)) continue;
    const row = rowValue as string[];
    const geographyCode = row[geographyIndex];
    if (!supportedCodes.has(geographyCode)) continue;

    const rawMedianGrossRent = Number(row[rentIndex]);
    const rawMedianHouseholdIncome = Number(row[incomeIndex]);
    const rawAnnualPropertyTax = Number(row[annualTaxIndex]);
    const rawMedianHomeValue = Number(row[medianValueIndex]);
    const estimate: CensusAcsEstimate = {};
    if (Number.isFinite(rawMedianGrossRent) && rawMedianGrossRent > 0) {
      estimate.medianGrossRent = Math.round(rawMedianGrossRent);
    }
    if (Number.isFinite(rawMedianHouseholdIncome) && rawMedianHouseholdIncome > 0) {
      estimate.medianHouseholdIncome = Math.round(rawMedianHouseholdIncome);
    }
    if (
      Number.isFinite(rawAnnualPropertyTax) &&
      rawAnnualPropertyTax > 0 &&
      Number.isFinite(rawMedianHomeValue) &&
      rawMedianHomeValue > 0
    ) {
      estimate.propertyTaxRate = Number(
        ((rawAnnualPropertyTax / rawMedianHomeValue) * 100).toFixed(2)
      );
    }
    if (Object.keys(estimate).length > 0) {
      estimates.set(geographyCode, {
        ...estimate,
      });
    }
  }

  if (estimates.size === 0) {
    throw new Error(`Census ACS ${year} returned no estimates for the requested geography`);
  }

  return estimates;
}

async function fetchCensusAcsYear(
  year: number,
  apiKey: string
): Promise<CensusAcsYearEstimates> {
  const [metros, national] = await Promise.all([
    fetchCensusAcsGeographyYear(
      year,
      apiKey,
      CENSUS_CBSA_GEOGRAPHY,
      '*',
      new Set(Object.values(METRO_CBSA_MAP))
    ),
    fetchCensusAcsGeographyYear(year, apiKey, CENSUS_US_GEOGRAPHY, '1', new Set(['1'])),
  ]);
  return { metros, national: national.get('1') };
}

async function fetchCensusAcsLocationDemographics(): Promise<CensusLocationDemographicsResult> {
  const apiKey = process.env.CENSUS_API_KEY?.trim();
  if (!apiKey) {
    return {
      locations: {},
      status: 'unconfigured',
      locationCount: 0,
      message: 'Set CENSUS_API_KEY to enable Census ACS rent and income estimates',
    };
  }
  if (cachedCensusResult && Date.now() - cachedCensusTimestamp < CENSUS_CACHE_TTL_MS) {
    return cachedCensusResult;
  }

  const latestAvailableYear = new Date().getUTCFullYear() - 1;
  let latestEstimates: CensusAcsYearEstimates | undefined;
  let asOf: number | undefined;
  let latestError = 'No recent Census ACS 1-year dataset was available';

  for (let year = latestAvailableYear; year >= latestAvailableYear - 2; year--) {
    try {
      latestEstimates = await fetchCensusAcsYear(year, apiKey);
      asOf = year;
      break;
    } catch (error) {
      latestError = error instanceof Error ? error.message : 'Census ACS request failed';
    }
  }

  if (!latestEstimates || asOf === undefined) {
    return { locations: {}, status: 'error', locationCount: 0, message: latestError };
  }

  let previousEstimates: CensusAcsYearEstimates | undefined;
  let previousYearError: string | undefined;
  try {
    previousEstimates = await fetchCensusAcsYear(asOf - 1, apiKey);
  } catch (error) {
    previousYearError =
      error instanceof Error ? error.message : 'Previous-year Census ACS request failed';
  }

  const locations: Record<string, LiveLocationDemographicUpdate> = {};
  for (const [locationId, cbsaCode] of Object.entries(METRO_CBSA_MAP)) {
    const current = latestEstimates.metros.get(cbsaCode);
    if (!current) continue;

    const previous = previousEstimates?.metros.get(cbsaCode);
    locations[locationId] = {
      medianGrossRent: current.medianGrossRent,
      medianHouseholdIncome: current.medianHouseholdIncome,
      propertyTaxRate: current.propertyTaxRate,
      medianGrossRentYoY:
        current.medianGrossRent !== undefined && previous?.medianGrossRent !== undefined
          ? Number(
              (
                ((current.medianGrossRent - previous.medianGrossRent) /
                  previous.medianGrossRent) *
                100
              ).toFixed(1)
            )
          : undefined,
    };
  }

  if (latestEstimates.national) {
    const previous = previousEstimates?.national;
    locations['us-national'] = {
      medianGrossRent: latestEstimates.national.medianGrossRent,
      medianHouseholdIncome: latestEstimates.national.medianHouseholdIncome,
      propertyTaxRate: latestEstimates.national.propertyTaxRate,
      medianGrossRentYoY:
        latestEstimates.national.medianGrossRent !== undefined &&
        previous?.medianGrossRent !== undefined
          ? Number(
              (
                ((latestEstimates.national.medianGrossRent - previous.medianGrossRent) /
                  previous.medianGrossRent) *
                100
              ).toFixed(1)
            )
          : undefined,
    };
  }

  if (Object.keys(locations).length === 0) {
    return {
      locations: {},
      status: 'error',
      asOf: String(asOf),
      locationCount: 0,
      message: 'Census ACS returned no estimates for configured locations',
    };
  }

  const messages = [];
  if (previousYearError) messages.push(`Rent YoY unavailable: ${previousYearError}`);
  const configuredLocationCount = Object.keys(METRO_CBSA_MAP).length + 1;
  if (Object.keys(locations).length < configuredLocationCount) {
    messages.push(
      `ACS estimates returned for ${Object.keys(locations).length} of ${configuredLocationCount} configured locations`
    );
  }

  const result: CensusLocationDemographicsResult = {
    locations,
    status: 'live',
    asOf: String(asOf),
    locationCount: Object.keys(locations).length,
    message: messages.length > 0 ? messages.join('; ') : undefined,
  };
  cachedCensusResult = result;
  cachedCensusTimestamp = Date.now();
  return result;
}

function formatRealtorMonth(yyyymm: string): string {
  const clean = yyyymm.trim();
  if (clean.length !== 6) return clean;
  const year = clean.slice(0, 4);
  const monthIdx = Number.parseInt(clean.slice(4, 6), 10) - 1;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[monthIdx] || clean.slice(4, 6)} ${year.slice(2)}`;
}

function formatRealtorIsoMonth(yyyymm: string): string {
  const clean = yyyymm.trim();
  if (clean.length !== 6) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4, 6)}`;
}

interface ParsedRealtorRow {
  monthDate: string; // YYYYMM
  cbsaCode?: string;
  title: string;
  medianListingPrice: number;
  medianListingPriceYoY: number;
  pricePerSqFt: number;
  pricePerSqFtYoY: number;
  activeInventory: number;
  activeInventoryYoY: number;
  newListingCount: number;
  pendingSalesCount: number;
  medianDaysOnMarket: number;
  medianDaysOnMarketYoY: number;
  priceCutPercent: number;
}

function parseRealtorRowFromCols(
  cols: string[],
  colIdx: Record<string, number>,
  isCountry: boolean
): ParsedRealtorRow | null {
  const num = (key: string): number => {
    const i = colIdx[key];
    if (i === undefined) return Number.NaN;
    const v = Number.parseFloat(cols[i] || '');
    return Number.isFinite(v) ? v : Number.NaN;
  };
  const str = (key: string): string => {
    const i = colIdx[key];
    return i === undefined ? '' : (cols[i] || '').replace(/\r/g, '').trim();
  };

  const monthDate = str('month_date_yyyymm');
  if (!/^\d{6}$/.test(monthDate)) return null;

  const medianPrice = num('median_listing_price');
  const activeCount = num('active_listing_count');
  if (Number.isNaN(medianPrice) || Number.isNaN(activeCount)) return null;

  const ppsf = num('median_listing_price_per_square_foot');
  const dom = num('median_days_on_market');
  const domYyFrac = num('median_days_on_market_yy');
  const domDays = Number.isNaN(dom) ? 45 : Math.round(dom);
  const domYoYDays =
    !Number.isNaN(domYyFrac) && 1 + domYyFrac > 0.05
      ? Math.round(domDays - domDays / (1 + domYyFrac))
      : 0;

  const priceCutFrac = num('price_reduced_share');
  const newListings = num('new_listing_count');
  const pendingListings = num('pending_listing_count');

  return {
    monthDate,
    cbsaCode: isCountry ? undefined : str('cbsa_code'),
    title: isCountry ? str('country') || 'United States' : str('cbsa_title'),
    medianListingPrice: Math.round(medianPrice),
    medianListingPriceYoY: Number.isNaN(num('median_listing_price_yy'))
      ? 0
      : Number((num('median_listing_price_yy') * 100).toFixed(1)),
    pricePerSqFt: Number.isNaN(ppsf) ? 0 : Math.round(ppsf),
    pricePerSqFtYoY: Number.isNaN(num('median_listing_price_per_square_foot_yy'))
      ? 0
      : Number((num('median_listing_price_per_square_foot_yy') * 100).toFixed(1)),
    activeInventory: Math.round(activeCount),
    activeInventoryYoY: Number.isNaN(num('active_listing_count_yy'))
      ? 0
      : Number((num('active_listing_count_yy') * 100).toFixed(1)),
    newListingCount: Number.isNaN(newListings) ? 0 : Math.round(newListings),
    pendingSalesCount: Number.isNaN(pendingListings) ? 0 : Math.round(pendingListings),
    medianDaysOnMarket: domDays,
    medianDaysOnMarketYoY: domYoYDays,
    priceCutPercent: Number.isNaN(priceCutFrac)
      ? 0
      : Number((priceCutFrac * 100).toFixed(1)),
  };
}

function buildColIndex(headerLine: string): Record<string, number> {
  const headers = parseCsvLine(headerLine.replace(/\r/g, ''));
  const map: Record<string, number> = {};
  headers.forEach((h, i) => {
    map[h.trim()] = i;
  });
  return map;
}

async function fetchRealtorHistory(): Promise<
  Record<
    string,
    {
      historicalInventory: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalPrices: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalDaysOnMarket: Array<{ date: string; value: number }>;
    }
  >
> {
  const now = Date.now();
  if (
    cachedHousingHistory &&
    now - cachedHousingHistory.timestamp < HOUSING_HISTORY_TTL_MS
  ) {
    return cachedHousingHistory.byLocId;
  }

  const perLocRows = new Map<string, Map<string, ParsedRealtorRow>>();
  for (const locId of [...Object.keys(METRO_CBSA_MAP), 'us-national']) {
    perLocRows.set(locId, new Map());
  }

  // Fetch Country history (39 KB) + stream Metro history (33.7 MB, filtering only target CBSAs)
  const [countryRes, metroRes] = await Promise.all([
    fetch(REALTOR_COUNTRY_HISTORY_URL, {
      headers: { 'User-Agent': 'RealtySpecs/1.0' },
      signal: AbortSignal.timeout(15000),
    }),
    fetch(REALTOR_METRO_HISTORY_URL, {
      headers: { 'User-Agent': 'RealtySpecs/1.0' },
      signal: AbortSignal.timeout(25000),
    }),
  ]);

  if (countryRes.ok) {
    const csvText = await countryRes.text();
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length > 1) {
      const colIdx = buildColIndex(lines[0]);
      const natMap = perLocRows.get('us-national')!;
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const row = parseRealtorRowFromCols(cols, colIdx, true);
        if (row && row.title === 'United States') {
          natMap.set(row.monthDate, row);
        }
      }
    }
  }

  if (metroRes.ok && metroRes.body) {
    const decoder = new TextDecoder();
    let buffer = '';
    let colIdx: Record<string, number> | null = null;

    for await (const chunk of metroRes.body as AsyncIterable<Uint8Array>) {
      buffer += decoder.decode(chunk, { stream: true });
      let newlineIdx: number;
      while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIdx).replace(/\r/g, '');
        buffer = buffer.slice(newlineIdx + 1);
        if (!line) continue;

        if (!colIdx) {
          colIdx = buildColIndex(line);
          continue;
        }

        // Fast pre-check on 2nd CSV field (cbsa_code) before full CSV parsing
        const firstComma = line.indexOf(',');
        const secondComma = firstComma !== -1 ? line.indexOf(',', firstComma + 1) : -1;
        if (firstComma === -1 || secondComma === -1) continue;
        const cbsa = line.slice(firstComma + 1, secondComma).trim();
        const locId = CBSA_TO_LOCATION_ID.get(cbsa);
        if (!locId) continue;

        const cols = parseCsvLine(line);
        const row = parseRealtorRowFromCols(cols, colIdx, false);
        if (row) {
          perLocRows.get(locId)!.set(row.monthDate, row);
        }
      }
    }
  }

  const byLocId: Record<
    string,
    {
      historicalInventory: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalPrices: Array<{ date: string; value: number; secondaryValue?: number }>;
      historicalDaysOnMarket: Array<{ date: string; value: number }>;
    }
  > = {};

  for (const [locId, monthMap] of perLocRows.entries()) {
    const sorted = Array.from(monthMap.values())
      .sort((a, b) => a.monthDate.localeCompare(b.monthDate))
      .slice(-24);

    if (sorted.length > 0) {
      byLocId[locId] = {
        historicalInventory: sorted.map((r) => ({
          date: formatRealtorMonth(r.monthDate),
          value: r.activeInventory,
          secondaryValue: r.pendingSalesCount > 0 ? r.pendingSalesCount : undefined,
        })),
        historicalPrices: sorted.map((r) => ({
          date: formatRealtorMonth(r.monthDate),
          value: r.medianListingPrice,
          secondaryValue: r.pricePerSqFt > 0 ? r.pricePerSqFt : undefined,
        })),
        historicalDaysOnMarket: sorted.map((r) => ({
          date: formatRealtorMonth(r.monthDate),
          value: r.medianDaysOnMarket,
        })),
      };
    }
  }

  if (Object.keys(byLocId).length > 0) {
    cachedHousingHistory = { byLocId, timestamp: now };
  }

  return byLocId;
}

async function fetchRealtorComHousingMarkets(): Promise<{
  markets: Record<string, LiveHousingMarketUpdate>;
  asOf?: string;
  isLive: boolean;
  error?: string;
}> {
  try {
    const [metroCurrRes, countryCurrRes, historyByLoc] = await Promise.all([
      fetch(REALTOR_METRO_CURRENT_URL, {
        headers: { 'User-Agent': 'RealtySpecs/1.0' },
        signal: AbortSignal.timeout(10000),
      }),
      fetch(REALTOR_COUNTRY_CURRENT_URL, {
        headers: { 'User-Agent': 'RealtySpecs/1.0' },
        signal: AbortSignal.timeout(10000),
      }),
      fetchRealtorHistory().catch(() => ({} as Record<string, {
        historicalInventory: Array<{ date: string; value: number; secondaryValue?: number }>;
        historicalPrices: Array<{ date: string; value: number; secondaryValue?: number }>;
        historicalDaysOnMarket: Array<{ date: string; value: number }>;
      }>)),
    ]);

    if (!metroCurrRes.ok) {
      throw new Error(`Realtor.com Metro CSV HTTP ${metroCurrRes.status}`);
    }

    const markets: Record<string, LiveHousingMarketUpdate> = {};
    let latestMonth = '';

    const toUpdate = (locId: string, row: ParsedRealtorRow): LiveHousingMarketUpdate => {
      const mos =
        row.pendingSalesCount > 0
          ? Number((row.activeInventory / row.pendingSalesCount).toFixed(1))
          : 4.0;
      const marketType: LiveHousingMarketUpdate['marketType'] =
        mos < 3.0 ? 'Seller Market' : mos <= 4.5 ? 'Balanced Market' : 'Strong Buyer Market';
      const isoMonth = formatRealtorIsoMonth(row.monthDate);
      if (isoMonth > latestMonth) latestMonth = isoMonth;

      const hist = historyByLoc[locId];
      return {
        locationId: locId,
        cbsaCode: row.cbsaCode,
        cbsaTitle: row.title,
        monthDate: isoMonth,
        marketType,
        medianListingPrice: row.medianListingPrice,
        medianListingPriceYoY: row.medianListingPriceYoY,
        pricePerSqFt: row.pricePerSqFt,
        pricePerSqFtYoY: row.pricePerSqFtYoY,
        activeInventory: row.activeInventory,
        activeInventoryYoY: row.activeInventoryYoY,
        newListingCount: row.newListingCount,
        pendingSalesCount: row.pendingSalesCount,
        monthsOfSupply: mos,
        medianDaysOnMarket: row.medianDaysOnMarket,
        medianDaysOnMarketYoY: row.medianDaysOnMarketYoY,
        priceCutPercent: row.priceCutPercent,
        historicalInventory: hist?.historicalInventory || [],
        historicalPrices: hist?.historicalPrices || [],
        historicalDaysOnMarket: hist?.historicalDaysOnMarket || [],
      };
    };

    const metroCsv = await metroCurrRes.text();
    const metroLines = metroCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (metroLines.length > 1) {
      const colIdx = buildColIndex(metroLines[0]);
      for (let i = 1; i < metroLines.length; i++) {
        const line = metroLines[i];
        const firstComma = line.indexOf(',');
        const secondComma = firstComma !== -1 ? line.indexOf(',', firstComma + 1) : -1;
        if (firstComma === -1 || secondComma === -1) continue;
        const cbsa = line.slice(firstComma + 1, secondComma).trim();
        const locId = CBSA_TO_LOCATION_ID.get(cbsa);
        if (!locId) continue;

        const cols = parseCsvLine(line);
        const row = parseRealtorRowFromCols(cols, colIdx, false);
        if (row) {
          markets[locId] = toUpdate(locId, row);
        }
      }
    }

    if (countryCurrRes.ok) {
      const countryCsv = await countryCurrRes.text();
      const countryLines = countryCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (countryLines.length > 1) {
        const colIdx = buildColIndex(countryLines[0]);
        for (let i = 1; i < countryLines.length; i++) {
          const cols = parseCsvLine(countryLines[i]);
          const row = parseRealtorRowFromCols(cols, colIdx, true);
          if (row && row.title === 'United States') {
            markets['us-national'] = toUpdate('us-national', row);
            break;
          }
        }
      }
    }

    const metroCount = Object.keys(markets).length;
    return {
      markets,
      asOf: latestMonth || undefined,
      isLive: metroCount > 0,
      error: metroCount === 0 ? 'No matching metro rows found in CSV' : undefined,
    };
  } catch (err) {
    return {
      markets: {},
      isLive: false,
      error: err instanceof Error ? err.message : 'Realtor.com housing fetch failed',
    };
  }
}

async function buildLiveMarketData(): Promise<MarketDataPayload> {
  const currentYear = new Date().getFullYear();
  const treasuryYears = [
    currentYear,
    currentYear - 1,
    currentYear - 2,
    currentYear - 3,
    currentYear - 4,
  ];

  // 1. Fetch 5 years of U.S. Treasury Yields, Freddie Mac PMMS, MBB ETF, S&P 500, and RSS News in parallel
  let treasuryRows: TreasuryRow[] = [];
  let treasuryStatus: 'live' | 'fallback' = 'fallback';
  let treasuryError: string | undefined;

  let pmmsRows: PmmsRow[] = [];
  let pmmsStatus: 'live' | 'fallback' = 'fallback';
  let pmmsError: string | undefined;

  let mbsEtf: MbbQuote | undefined;
  let mbsHistory: TimeSeriesPoint[] = [];
  let mbsStatus: 'live' | 'fallback' = 'fallback';
  let mbsError: string | undefined;

  let sp500: Sp500Quote | undefined;
  let sp500History: TimeSeriesPoint[] = [];
  let sp500Status: 'live' | 'fallback' = 'fallback';
  let sp500Error: string | undefined;

  let newsResult: { items: NewsItem[]; isLive: boolean } = { items: [], isLive: false };
  let housingResult: {
    markets: Record<string, LiveHousingMarketUpdate>;
    asOf?: string;
    isLive: boolean;
    error?: string;
  } = { markets: {}, isLive: false };
  let censusResult: CensusLocationDemographicsResult = {
    locations: {},
    status: 'unconfigured',
    locationCount: 0,
    message: 'Set CENSUS_API_KEY to enable Census ACS rent and income estimates',
  };

  try {
    const [
      treasuryResults,
      pmmsRes,
      mbbRes,
      sp500Res,
      newsRes,
      housingRes,
      censusRes,
    ] = await Promise.all([
      Promise.allSettled(treasuryYears.map((y) => fetchTreasuryYearCsv(y))),
      fetchFreddieMacPmms().then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
      fetchYahooQuoteAndHistory('MBB').then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
      fetchYahooQuoteAndHistory('^GSPC').then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
      fetchLiveNews().then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
      fetchRealtorComHousingMarkets().then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
      fetchCensusAcsLocationDemographics().then(
        (val) => ({ status: 'fulfilled' as const, value: val }),
        (err) => ({ status: 'rejected' as const, reason: err })
      ),
    ]);

    const combinedTreasury: TreasuryRow[] = [];
    for (const r of treasuryResults) {
      if (r.status === 'fulfilled') {
        combinedTreasury.push(...r.value);
      }
    }
    treasuryRows = combinedTreasury.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    if (treasuryRows.length >= 2) {
      treasuryStatus = 'live';
    } else {
      treasuryError = 'Insufficient Treasury rows returned';
    }

    if (pmmsRes.status === 'fulfilled' && pmmsRes.value.length >= 2) {
      pmmsRows = pmmsRes.value;
      pmmsStatus = 'live';
    } else {
      pmmsError =
        pmmsRes.status === 'rejected'
          ? pmmsRes.reason instanceof Error
            ? pmmsRes.reason.message
            : 'PMMS fetch failed'
          : 'Insufficient PMMS rows returned';
    }

    if (mbbRes.status === 'fulfilled') {
      mbsEtf = mbbRes.value.quote;
      mbsHistory = mbbRes.value.history;
      mbsStatus = 'live';
    } else {
      mbsError =
        mbbRes.reason instanceof Error ? mbbRes.reason.message : 'MBB fetch failed';
    }

    if (sp500Res.status === 'fulfilled') {
      sp500 = sp500Res.value.quote;
      sp500History = sp500Res.value.history;
      sp500Status = 'live';
    } else {
      sp500Error =
        sp500Res.reason instanceof Error ? sp500Res.reason.message : 'S&P 500 fetch failed';
    }

    if (newsRes.status === 'fulfilled') {
      newsResult = newsRes.value;
    }

    if (housingRes.status === 'fulfilled') {
      housingResult = housingRes.value;
    } else {
      housingResult = {
        markets: {},
        isLive: false,
        error:
          housingRes.reason instanceof Error
            ? housingRes.reason.message
            : 'Housing data fetch failed',
      };
    }

    if (censusRes.status === 'fulfilled') {
      censusResult = censusRes.value;
    } else {
      censusResult = {
        locations: {},
        status: 'error',
        locationCount: 0,
        message:
            censusRes.reason instanceof Error
              ? censusRes.reason.message
              : 'Census ACS data fetch failed',
      };
    }
  } catch (err) {
    treasuryError = err instanceof Error ? err.message : 'Market data fetch failed';
  }

  const latestTreasury = treasuryRows[0] || {
    date: '11/20/2026',
    isoDate: '2026-11-20',
    y2: 4.63,
    y5: 4.71,
    y10: 4.92,
    y30: 5.31,
  };
  const prevTreasury = treasuryRows[1] || latestTreasury;

  const yieldCurve = {
    asOf: latestTreasury.isoDate,
    y2: {
      value: latestTreasury.y2,
      change: Number((latestTreasury.y2 - prevTreasury.y2).toFixed(2)),
    },
    y5: {
      value: latestTreasury.y5,
      change: Number((latestTreasury.y5 - prevTreasury.y5).toFixed(2)),
    },
    y10: {
      value: latestTreasury.y10,
      change: Number((latestTreasury.y10 - prevTreasury.y10).toFixed(2)),
    },
    y30: {
      value: latestTreasury.y30,
      change: Number((latestTreasury.y30 - prevTreasury.y30).toFixed(2)),
    },
  };

  // Monthly 10Y Treasury map (for trailing 12-month spread chart)
  const monthlyTreasuryMap = new Map<string, number>();
  for (const row of treasuryRows) {
    const ym = row.isoDate.slice(0, 7);
    if (!monthlyTreasuryMap.has(ym)) {
      monthlyTreasuryMap.set(ym, row.y10);
    }
  }

  // 2. Fetch FRED API Series if FRED_API_KEY is configured in environment
  const fredKey = process.env.FRED_API_KEY?.trim();
  let fredStatus: 'live' | 'unconfigured' | 'error' = 'unconfigured';
  let fredAsOf: string | undefined;
  let fredMessage: string | undefined;

  let mortgage30Y: LiveSeriesPoint | undefined;
  let mortgage15Y: LiveSeriesPoint | undefined;
  let fedFunds: MarketDataPayload['fedFunds'] | undefined;
  let coreCpiYoY: LiveSeriesPoint | undefined;
  let unemployment: LiveSeriesPoint | undefined;
  let gdpGrowth: LiveSeriesPoint | undefined;
  let wtiCrude: LiveSeriesPoint | undefined;
  let fedMbsHoldingsBillions: LiveSeriesPoint | undefined;
  const monthlyMortgage30Map = new Map<string, number>();
  let macroSeries: TimeSeriesPoint[] = BASELINE_MACRO_SERIES;

  if (fredKey) {
    try {
      const [
        m30Res,
        m15Res,
        taruRes,
        tarlRes,
        cpiRes,
        unrateRes,
        gdpRes,
        wtiRes,
        mbsRes,
      ] = await Promise.allSettled([
        fetchFredSeries('MORTGAGE30US', fredKey, 56),
        fetchFredSeries('MORTGAGE15US', fredKey, 8),
        fetchFredSeries('DFEDTARU', fredKey, 4),
        fetchFredSeries('DFEDTARL', fredKey, 4),
        fetchFredSeries('CPILFESL', fredKey, 16),
        fetchFredSeries('UNRATE', fredKey, 60),
        fetchFredSeries('A191RL1Q225SBEA', fredKey, 20),
        fetchFredSeries('DCOILWTICO', fredKey, 8),
        fetchFredSeries('WSHOMCB', fredKey, 6),
      ]);

      let anyLive = false;

      if (m30Res.status === 'fulfilled' && m30Res.value.length > 0) {
        anyLive = true;
        const obs = m30Res.value;
        const latest = obs[0];
        const prev = obs[1] || latest;
        fredAsOf = latest.date;
        mortgage30Y = {
          value: latest.value,
          change: Number((latest.value - prev.value).toFixed(2)),
          asOf: latest.date,
          source: 'FRED (Freddie Mac PMMS)',
        };
        for (const pt of obs) {
          const ym = pt.date.slice(0, 7);
          if (!monthlyMortgage30Map.has(ym)) {
            monthlyMortgage30Map.set(ym, pt.value);
          }
        }
      }

      if (m15Res.status === 'fulfilled' && m15Res.value.length > 0) {
        anyLive = true;
        const latest = m15Res.value[0];
        const prev = m15Res.value[1] || latest;
        mortgage15Y = {
          value: latest.value,
          change: Number((latest.value - prev.value).toFixed(2)),
          asOf: latest.date,
          source: 'FRED (Freddie Mac PMMS)',
        };
      }

      if (
        taruRes.status === 'fulfilled' &&
        tarlRes.status === 'fulfilled' &&
        taruRes.value.length > 0 &&
        tarlRes.value.length > 0
      ) {
        anyLive = true;
        const latestU = taruRes.value[0];
        const prevU = taruRes.value[1] || latestU;
        const latestL = tarlRes.value[0];
        fedFunds = {
          lower: latestL.value,
          upper: latestU.value,
          change: Number((latestU.value - prevU.value).toFixed(2)),
          asOf: latestU.date,
          source: 'FRED (FOMC Target)',
        };
      }

      if (cpiRes.status === 'fulfilled' && cpiRes.value.length >= 14) {
        anyLive = true;
        const obs = cpiRes.value;
        const latestYoY = ((obs[0].value / obs[12].value) - 1) * 100;
        const prevYoY = ((obs[1].value / obs[13].value) - 1) * 100;
        coreCpiYoY = {
          value: Number(latestYoY.toFixed(1)),
          change: Number((latestYoY - prevYoY).toFixed(1)),
          asOf: obs[0].date,
          source: 'FRED (BLS Core CPI)',
        };
      }

      if (unrateRes.status === 'fulfilled' && unrateRes.value.length > 0) {
        anyLive = true;
        const latest = unrateRes.value[0];
        const prev = unrateRes.value[1] || latest;
        unemployment = {
          value: latest.value,
          change: Number((latest.value - prev.value).toFixed(1)),
          asOf: latest.date,
          source: 'FRED (BLS)',
        };
      }

      if (gdpRes.status === 'fulfilled' && gdpRes.value.length > 0) {
        anyLive = true;
        const latest = gdpRes.value[0];
        const prev = gdpRes.value[1] || latest;
        gdpGrowth = {
          value: Number(latest.value.toFixed(1)),
          change: Number((latest.value - prev.value).toFixed(1)),
          asOf: latest.date,
          source: 'FRED (BEA Real GDP)',
        };
      }

      // Build combined live macro series if unemployment or GDP came from FRED
      if (
        unrateRes.status === 'fulfilled' &&
        unrateRes.value.length > 0
      ) {
        const gdpByQuarter = new Map<string, number>();
        if (gdpRes.status === 'fulfilled') {
          for (const pt of gdpRes.value) {
            gdpByQuarter.set(pt.date.slice(0, 7), pt.value);
          }
        }
        let lastKnownGdp = gdpGrowth?.value ?? 2.8;
        const chronological = [...unrateRes.value].reverse();
        macroSeries = chronological.map((pt) => {
          const ym = pt.date.slice(0, 7);
          const qGdp = gdpByQuarter.get(ym);
          if (qGdp !== undefined) lastKnownGdp = Number(qGdp.toFixed(1));
          return {
            isoDate: pt.date,
            value: pt.value,
            secondaryValue: lastKnownGdp,
          };
        });
      }

      if (wtiRes.status === 'fulfilled' && wtiRes.value.length > 0) {
        anyLive = true;
        const latest = wtiRes.value[0];
        const prev = wtiRes.value[1] || latest;
        wtiCrude = {
          value: Number(latest.value.toFixed(2)),
          change: Number((latest.value - prev.value).toFixed(2)),
          asOf: latest.date,
          source: 'FRED (EIA WTI)',
        };
      }

      if (mbsRes.status === 'fulfilled' && mbsRes.value.length > 0) {
        anyLive = true;
        const latest = mbsRes.value[0];
        const prev = mbsRes.value[1] || latest;
        const latestB = latest.value / 1000;
        const prevB = prev.value / 1000;
        fedMbsHoldingsBillions = {
          value: Number(latestB.toFixed(1)),
          change: Number((latestB - prevB).toFixed(1)),
          asOf: latest.date,
          source: 'FRED (Fed H.4.1)',
        };
      }

      fredStatus = anyLive ? 'live' : 'error';
      if (!anyLive) {
        fredMessage = 'FRED API returned no valid observations';
      }
    } catch {
      fredStatus = 'error';
      fredMessage = 'Unable to reach FRED API';
    }
  } else {
    fredMessage = 'Set FRED_API_KEY in Secrets to enable live macro feeds (CPI, Fed Target, Jobs, GDP)';
  }

  // Fallback / Zero-Key Primary for 30Y & 15Y Mortgage Rates via Freddie Mac PMMS CSV
  if (pmmsStatus === 'live' && pmmsRows.length > 0) {
    const latestPmms = pmmsRows[0];
    const prevPmms = pmmsRows[1] || latestPmms;

    if (!mortgage30Y) {
      mortgage30Y = {
        value: Number(latestPmms.pmms30.toFixed(2)),
        change: Number((latestPmms.pmms30 - prevPmms.pmms30).toFixed(2)),
        asOf: latestPmms.isoDate,
        source: 'Freddie Mac PMMS',
      };
    }

    if (!mortgage15Y && latestPmms.pmms15 !== undefined) {
      const prev15 = prevPmms.pmms15 ?? latestPmms.pmms15;
      mortgage15Y = {
        value: Number(latestPmms.pmms15.toFixed(2)),
        change: Number((latestPmms.pmms15 - prev15).toFixed(2)),
        asOf: latestPmms.isoDate,
        source: 'Freddie Mac PMMS',
      };
    }

    if (monthlyMortgage30Map.size === 0) {
      for (const row of pmmsRows) {
        const ym = row.isoDate.slice(0, 7);
        if (!monthlyMortgage30Map.has(ym)) {
          monthlyMortgage30Map.set(ym, row.pmms30);
        }
      }
    }
  }

  // Trailing 12-month spread series
  const monthKeys = Array.from(monthlyTreasuryMap.keys())
    .sort((a, b) => a.localeCompare(b))
    .slice(-12);

  const historicalRatesVsTreasury = monthKeys.map((ym) => {
    const t10 = monthlyTreasuryMap.get(ym) ?? latestTreasury.y10;
    const m30 = monthlyMortgage30Map.get(ym);
    return {
      date: formatMonthLabel(`${ym}-01`),
      value: m30 !== undefined ? Number(m30.toFixed(2)) : Number((t10 + 2.35).toFixed(2)),
      secondaryValue: Number(t10.toFixed(2)),
    };
  });

  // Multi-year chronological historical series for the 5 Home Screen Hero Cards
  const pmmsChronological: TimeSeriesPoint[] = [...pmmsRows]
    .reverse()
    .map((r) => ({
      isoDate: r.isoDate,
      value: Number(r.pmms30.toFixed(2)),
      secondaryValue: r.pmms15 !== undefined ? Number(r.pmms15.toFixed(2)) : undefined,
    }));

  const treasuryChronological: TimeSeriesPoint[] = [...treasuryRows]
    .reverse()
    .map((r) => ({
      isoDate: r.isoDate,
      value: Number(r.y10.toFixed(2)),
      secondaryValue: Number(r.y30.toFixed(2)),
    }));

  return {
    fetchedAt: new Date().toISOString(),
    sources: {
      treasury: {
        status: treasuryStatus,
        provider: 'U.S. Department of the Treasury',
        asOf: latestTreasury.isoDate,
        error: treasuryError,
      },
      pmms: {
        status: pmmsStatus,
        provider: 'Freddie Mac Primary Mortgage Market Survey',
        asOf: pmmsRows[0]?.isoDate,
        error: pmmsError,
      },
      mbs: {
        status: mbsStatus,
        provider: 'iShares MBS ETF (MBB)',
        asOf: mbsEtf?.asOf,
        error: mbsError,
      },
      sp500: {
        status: sp500Status,
        provider: 'S&P 500 Index (^GSPC)',
        asOf: sp500?.asOf,
        error: sp500Error,
      },
      news: {
        status: newsResult.isLive ? 'live' : 'fallback',
        provider: 'Yahoo Finance & Federal Reserve RSS',
        count: newsResult.items.length,
      },
      housing: {
        status: housingResult.isLive ? 'live' : 'fallback',
        provider: 'Realtor.com Economic Research (Monthly Metro & National CSV)',
        asOf: housingResult.asOf,
        metroCount: Object.keys(housingResult.markets).length,
        error: housingResult.error,
      },
      census: {
        status: censusResult.status,
        provider: CENSUS_PROVIDER,
        asOf: censusResult.asOf,
        locationCount: censusResult.locationCount,
        message: censusResult.message,
      },
      fred: {
        status: fredStatus,
        provider: 'Federal Reserve Economic Data (FRED)',
        asOf: fredAsOf,
        message: fredMessage,
      },
    },
    yieldCurve,
    mbsEtf,
    sp500,
    mortgage30Y,
    mortgage15Y,
    fedFunds,
    coreCpiYoY,
    unemployment,
    gdpGrowth,
    wtiCrude,
    fedMbsHoldingsBillions,
    historicalRatesVsTreasury,
    historicalSeries: {
      mortgage30y: pmmsChronological,
      mbsEtf: mbsHistory,
      sp500: sp500History,
      treasury: treasuryChronological,
      macro: macroSeries,
    },
    newsFeed: newsResult.items,
    housingMarkets: housingResult.markets,
    locationDemographics: censusResult.locations,
  };
}

export function createMarketDataApp() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/official-data-status', async (_req, res) => {
    try {
      const snapshotPath = path.join(
        __dirname,
        'src',
        'data',
        'official-data-snapshot.json'
      );
      const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(snapshot);
    } catch (error) {
      res.status(503).json({
        schemaVersion: 1,
        sources: {},
        error: error instanceof Error ? error.message : 'Official data status unavailable',
      });
    }
  });

  app.post('/api/official-data-refresh', async (_req, res) => {
    if (process.env.K_SERVICE) {
      res.status(503).json({
        error: 'Use scheduled refresh or CI for deployed official data ingestion',
      });
      return;
    }
    try {
      const snapshot = await refreshOfficialDataSafely();
      res.json(snapshot);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Official data refresh failed',
      });
    }
  });

  app.get('/api/market-data', async (req, res) => {
    try {
      const wantsRefresh = req.query.refresh === '1';
      const now = Date.now();
      const isCacheValid = cachedPayload !== null && now - cacheTimestamp < CACHE_TTL_MS;
      const canForceRefresh = wantsRefresh && now - lastForcedRefresh > REFRESH_COOLDOWN_MS;

      if (!isCacheValid || canForceRefresh) {
        if (wantsRefresh) lastForcedRefresh = now;
        cachedPayload = await buildLiveMarketData();
        cacheTimestamp = now;
      }

      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json(cachedPayload);
    } catch (err) {
      console.error('Market data error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Failed to retrieve live market data' });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

async function startServer() {
  const app = createMarketDataApp();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  void refreshOfficialDataSafely().catch((error) => {
    console.error(
      'Official data startup refresh failed:',
      error instanceof Error ? error.message : 'Unknown error'
    );
  });
  const refreshTimer = setInterval(() => {
    void refreshOfficialDataSafely().catch((error) => {
      console.error(
        'Scheduled official data refresh failed:',
        error instanceof Error ? error.message : 'Unknown error'
      );
    });
  }, 24 * 60 * 60 * 1000);
  refreshTimer.unref();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RealtySpecs server running at http://0.0.0.0:${PORT}`);
  });
}

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryPath === fileURLToPath(import.meta.url)) {
  startServer();
}
