export interface LocationData {
  id: string;
  name: string;
  state: string;
  region: string;
  tagline: string;
  marketType: 'Strong Buyer Market' | 'Balanced Market' | 'Seller Market' | 'High Inventory Transition';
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
  listToSaleRatio: number;
  averageRent: number;
  averageRentYoY: number;
  medianHouseholdIncome: number;
  medianGrossRent?: number;
  medianGrossRentYoY?: number;
  demographicsAsOf?: string;
  demographicsProvider?: string;
  propertyTaxRate?: number;
  appreciationAssumption?: number;
  rentInflationAssumption?: number;
  calculatorAssumptionsAsOf?: string;
  calculatorAssumptionsProvider?: string;
  submarkets: SubmarketData[];
  historicalInventory: HistoricalPoint[];
  historicalPrices: HistoricalPoint[];
  historicalDaysOnMarket: HistoricalPoint[];
  localDpaPrograms: DpaProgram[];
  isLive?: boolean;
  liveAsOf?: string;
  liveProvider?: string;
  cbsaTitle?: string;
}

export interface LiveHousingMarketUpdate {
  locationId: string;
  cbsaCode?: string;
  cbsaTitle: string;
  monthDate: string;
  marketType: 'Strong Buyer Market' | 'Balanced Market' | 'Seller Market';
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
  historicalInventory: HistoricalPoint[];
  historicalPrices: HistoricalPoint[];
  historicalDaysOnMarket: HistoricalPoint[];
}

export interface LiveLocationDemographicUpdate {
  medianGrossRent?: number;
  medianGrossRentYoY?: number;
  medianHouseholdIncome?: number;
  propertyTaxRate?: number;
}

export interface SubmarketData {
  id: string;
  name: string;
  type: string;
  pricePerSqFt: number;
  medianPrice: number;
  activeListings: number;
  inventoryYoY: number;
  daysOnMarket: number;
  rentalYield: number;
  priceCutRate: number;
  heatScore: number;
}

export interface HistoricalPoint {
  date: string;
  value: number;
  secondaryValue?: number;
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

export interface DpaProgram {
  name: string;
  agency: string;
  maxAssistance: string;
  type: 'Forgivable Grant' | '0% Deferred Second' | 'Silent Second Lien' | 'Matched Savings';
  qualification: string;
  incomeLimit: string;
}

export interface EconomicIndicator {
  id: string;
  name: string;
  shortName: string;
  value: string;
  numericValue: number;
  change: string;
  isPositive: boolean;
  category: 'Rates' | 'Bonds' | 'Macro';
  frequency: string;
  description: string;
  whyItMatters: string;
  impactOnBuyers: string;
  source?: string;
  asOf?: string;
  isLive?: boolean;
}

export interface YieldCurveSnapshot {
  asOf: string;
  y2: { value: number; change: number };
  y5: { value: number; change: number };
  y10: { value: number; change: number };
  y30: { value: number; change: number };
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

export interface MarketFeedSources {
  treasury: {
    status: 'live' | 'fallback';
    provider: string;
    asOf: string;
    error?: string;
  };
  pmms?: {
    status: 'live' | 'fallback';
    provider: string;
    asOf?: string;
    error?: string;
  };
  mbs?: {
    status: 'live' | 'fallback';
    provider: string;
    asOf?: string;
    error?: string;
  };
  sp500?: {
    status: 'live' | 'fallback';
    provider: string;
    asOf?: string;
    error?: string;
  };
  news?: {
    status: 'live' | 'fallback';
    provider: string;
    count: number;
  };
  housing?: {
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
}

export interface FedMeetingEvent {
  date: string;
  decisionExpected: string;
  probabilities: {
    cut50bps?: number;
    cut25bps: number;
    pause: number;
    hike?: number;
  };
  keyFocus: string;
  historicalAction: string;
}

export interface FinancingProgram {
  id: string;
  name: string;
  category: 'Non-QM' | 'Government' | 'Affordable Housing' | 'Specialty' | 'Investor';
  tagline: string;
  idealFor: string;
  keyFeatures: string[];
  creditRequirement: string;
  downPaymentMin: string;
  incomeVerification: string;
  dtLimits: string;
  ltvLimits: string;
  pros: string[];
  cons: string[];
  investorChecklist?: string[];
}

export interface GlossaryTerm {
  term: string;
  category: string;
  stage: string;
  definition: string;
  comparison: string;
  whyItMatters: string;
}

export interface LoanProgramReference {
  category: string;
  program: string;
  typicalMinimumDown: string;
  description: string;
  intendedFor: string;
  funFacts: string;
}

export type PrimaryNavSection =
  | 'home'
  | 'market_low_down'
  | 'housing_inventory'
  | 'financing_options'
  | 'calculators'
  | 'learn'
  | 'resources';

export type DepthLevel = 'short' | 'more' | 'dirty';

export type MarketLowDownTab = 'capital_markets' | 'bonds' | 'monetary' | 'fed_calendar';
export type HousingInventoryTab = 'supply' | 'value' | 'velocity' | 'local_market';
export type FinancingOptionsTab =
  | 'loan_programs'
  | 'standard_programs'
  | 'specialty'
  | 'local_dpa'
  | 'national_dpa'
  | 'non_qm';
export type CalculatorsTab = 'rent_vs_own' | 'mortgage_calc' | 'rate_buydown' | 'side_by_side';
export type LearnTab =
  | 'definitions'
  | 'loan_programs'
  | 'market_loan_edu'
  | 'product_edu'
  | 'home_buying_process'
  | 'articles';

export type HomeHeroMetricId =
  | 'current_rate'
  | 'mbs_bond'
  | 'sp500'
  | 'treasury_yields'
  | 'unemployment_gdp';

export type TimeRangeOption = '1M' | '3M' | '6M' | '1Y' | '3Y' | '5Y';

export type ModalType =
  | 'inventory'
  | 'price'
  | 'dom'
  | 'mortgage_rates'
  | 'bond_yields'
  | 'buydown'
  | 'fha_vs_conv'
  | 'rent_vs_own'
  | 'financing_options'
  | 'fed_calendar'
  | 'glossary'
  | 'submarket'
  | null;
