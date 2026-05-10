export type SymbolCategory = 'CURRENCY' | 'INDICES' | 'COMMODITY' | 'CRYPTO';

export type SymbolDef = {
  code: string;
  displayName: string;
  category: SymbolCategory;
  pipSize: number;
  digits: number;
  startPrice: number;
  spread: number;
  volatility: number;
  contractSize: number;
};

export const SYMBOLS: readonly SymbolDef[] = [
  // Currency (forex) — 100k contract size
  { code: 'EURUSD', displayName: 'EUR / USD', category: 'CURRENCY', pipSize: 0.0001, digits: 5, startPrice: 1.0850, spread: 2, volatility: 1.5, contractSize: 100_000 },
  { code: 'GBPUSD', displayName: 'GBP / USD', category: 'CURRENCY', pipSize: 0.0001, digits: 5, startPrice: 1.2670, spread: 2, volatility: 1.8, contractSize: 100_000 },
  { code: 'USDJPY', displayName: 'USD / JPY', category: 'CURRENCY', pipSize: 0.01, digits: 3, startPrice: 151.20, spread: 2, volatility: 1.4, contractSize: 100_000 },
  { code: 'AUDUSD', displayName: 'AUD / USD', category: 'CURRENCY', pipSize: 0.0001, digits: 5, startPrice: 0.6610, spread: 2, volatility: 1.6, contractSize: 100_000 },
  { code: 'USDCAD', displayName: 'USD / CAD', category: 'CURRENCY', pipSize: 0.0001, digits: 5, startPrice: 1.3540, spread: 2, volatility: 1.5, contractSize: 100_000 },

  // Indices
  { code: 'NAS100', displayName: 'Nasdaq 100', category: 'INDICES', pipSize: 0.1, digits: 1, startPrice: 18750.0, spread: 8, volatility: 5, contractSize: 1 },
  { code: 'SPX500', displayName: 'S&P 500', category: 'INDICES', pipSize: 0.1, digits: 1, startPrice: 5210.0, spread: 5, volatility: 4, contractSize: 1 },
  { code: 'DJ30',   displayName: 'Dow Jones 30', category: 'INDICES', pipSize: 1, digits: 0, startPrice: 39200, spread: 5, volatility: 6, contractSize: 1 },

  // Commodities
  { code: 'GOLD', displayName: 'Gold', category: 'COMMODITY', pipSize: 0.01, digits: 2, startPrice: 2330.50, spread: 5, volatility: 2, contractSize: 100 },
  { code: 'OIL',  displayName: 'Crude Oil', category: 'COMMODITY', pipSize: 0.01, digits: 2, startPrice: 82.40, spread: 4, volatility: 2.5, contractSize: 1000 },

  // Crypto
  { code: 'BTCUSD', displayName: 'BTC / USD', category: 'CRYPTO', pipSize: 0.5, digits: 2, startPrice: 67500, spread: 10, volatility: 30, contractSize: 1 },
  { code: 'ETHUSD', displayName: 'ETH / USD', category: 'CRYPTO', pipSize: 0.05, digits: 2, startPrice: 3450, spread: 8, volatility: 4, contractSize: 1 },
];

export const SYMBOL_BY_CODE = new Map(SYMBOLS.map((s) => [s.code, s] as const));
