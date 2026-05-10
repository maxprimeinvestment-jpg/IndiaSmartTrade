import type { ISODate } from './common';

export const MarketCategory = {
  CURRENCY: 'CURRENCY',
  INDICES: 'INDICES',
  COMMODITY: 'COMMODITY',
  CRYPTO: 'CRYPTO',
} as const;
export type MarketCategory = (typeof MarketCategory)[keyof typeof MarketCategory];

export type Symbol = {
  code: string;
  displayName: string;
  category: MarketCategory;
  pipSize: number;
  digits: number;
  visible: boolean;
};

export type Quote = {
  symbol: string;
  bid: number;
  ask: number;
  last: number;
  changePct24h: number;
  timestamp: number;
};

export const OHLCInterval = {
  M1: '1m',
  M5: '5m',
  M15: '15m',
  M30: '30m',
  H1: '1h',
  H4: '4h',
  D1: '1d',
} as const;
export type OHLCInterval = (typeof OHLCInterval)[keyof typeof OHLCInterval];

export type OHLC = {
  symbol: string;
  interval: OHLCInterval;
  startedAt: ISODate;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};
