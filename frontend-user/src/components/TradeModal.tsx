'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Minus, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import type { CurrencyCode, MarketHours, Quote } from '@shared/market';
import { formatNextOpenIST, isMarketOpen, nextOpen } from '@shared/market';

const LEVERAGES = [1, 5, 10, 20, 50, 100, 200, 400] as const;

type SymbolDef = {
  code: string;
  digits?: number;
  currency?: CurrencyCode;
  lotSize?: number;
  hours?: MarketHours | null;
  contractSize?: number;
  category?: string;
};

export function TradeModal({
  open,
  onClose,
  symbol,
  quote,
  symbolDef,
}: {
  open: boolean;
  onClose: () => void;
  symbol: string;
  quote?: Quote;
  symbolDef?: SymbolDef;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const isIndian = symbolDef?.currency === 'INR';
  const lotStep = symbolDef?.lotSize && symbolDef.lotSize >= 1 ? symbolDef.lotSize : 0.01;
  const defaultLots = lotStep >= 1 ? String(lotStep) : '0.10';
  const currencyPrefix = isIndian ? '₹' : '';
  const digits = symbolDef?.digits ?? 5;

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [lots, setLots] = useState(defaultLots);
  const [leverage, setLeverage] = useState<number>(100);
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');

  useEffect(() => {
    if (open) {
      setSide('BUY');
      setLots(defaultLots);
      setLeverage(100);
      setStopLoss('');
      setTakeProfit('');
    }
  }, [open, defaultLots]);

  const marketOpen = useMemo(() => isMarketOpen(symbolDef?.hours), [symbolDef?.hours]);
  const nextOpenStr = useMemo(
    () => (marketOpen ? null : formatNextOpenIST(nextOpen(symbolDef?.hours))),
    [marketOpen, symbolDef?.hours],
  );

  const mutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/trade/open', {
        symbol,
        side,
        lots: Number(lots),
        leverage,
        stopLoss: stopLoss ? Number(stopLoss) : undefined,
        takeProfit: takeProfit ? Number(takeProfit) : undefined,
      });
      return data;
    },
    onSuccess: () => {
      toast.success(`${side} order placed`);
      qc.invalidateQueries({ queryKey: ['positions'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
      onClose();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Trade failed'),
  });

  const price = side === 'BUY' ? quote?.ask : quote?.bid;
  const lotsNum = Number(lots) || 0;
  const unitMultiplier = symbolDef?.contractSize ?? 1;
  const notional = price ? lotsNum * unitMultiplier * price : 0;
  const margin = notional / leverage;

  const adjustLots = (deltaMul: number) => {
    const delta = deltaMul * lotStep;
    const next = Math.max(lotStep, Number((lotsNum + delta).toFixed(4)));
    setLots(lotStep >= 1 ? String(Math.round(next)) : next.toFixed(2));
  };

  const lotMismatch =
    isIndian && Math.abs(lotsNum / lotStep - Math.round(lotsNum / lotStep)) > 1e-9;
  const canSubmit = marketOpen && !lotMismatch && lotsNum > 0;
  const unitLabel = symbolDef?.category === 'INDIAN_EQUITY' ? 'shares' : 'lots';

  return (
    <Modal open={open} onClose={onClose} title={symbol} size="md">
      <div className="space-y-5">
        {!marketOpen && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">Market closed</p>
              <p className="opacity-90">
                {nextOpenStr
                  ? `New trades resume ${nextOpenStr}. Existing positions remain active.`
                  : 'New trades are disabled. Existing positions remain active.'}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-bg-elevated p-3">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-text-muted">Bid</p>
            <p className="font-mono text-base font-semibold text-bear tabular-nums">
              {quote ? `${currencyPrefix}${quote.bid.toFixed(digits)}` : '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-text-muted">Ask</p>
            <p className="font-mono text-base font-semibold text-bull tabular-nums">
              {quote ? `${currencyPrefix}${quote.ask.toFixed(digits)}` : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-bg-elevated p-1">
          <button
            type="button"
            onClick={() => setSide('SELL')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors',
              side === 'SELL'
                ? 'bg-bear-gradient text-white shadow-card'
                : 'text-text-muted hover:text-text',
            )}
          >
            <TrendingDown className="h-4 w-4" />
            Sell
          </button>
          <button
            type="button"
            onClick={() => setSide('BUY')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors',
              side === 'BUY'
                ? 'bg-bull-gradient text-white shadow-card'
                : 'text-text-muted hover:text-text',
            )}
          >
            <TrendingUp className="h-4 w-4" />
            Buy
          </button>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-xs font-medium text-text-muted">
              {isIndian ? unitLabel.charAt(0).toUpperCase() + unitLabel.slice(1) : 'Lots'}
            </label>
            {isIndian && (
              <span className="text-[10px] text-text-muted">
                Multiple of {lotStep}
              </span>
            )}
          </div>
          <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-bg-surface">
            <button
              type="button"
              onClick={() => adjustLots(-1)}
              className="grid w-11 place-items-center text-text-muted hover:bg-bg-elevated hover:text-text"
              aria-label="Decrease"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              step={lotStep}
              min={lotStep}
              value={lots}
              onChange={(e) => setLots(e.target.value)}
              className="flex-1 bg-transparent text-center font-mono text-sm tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => adjustLots(1)}
              className="grid w-11 place-items-center text-text-muted hover:bg-bg-elevated hover:text-text"
              aria-label="Increase"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {lotMismatch && (
            <p className="mt-1 text-[11px] text-bear">
              {symbol} trades in whole {unitLabel} only.
            </p>
          )}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-text-muted">Leverage</p>
          <div className="grid grid-cols-4 gap-1.5">
            {LEVERAGES.map((lev) => (
              <button
                key={lev}
                type="button"
                onClick={() => setLeverage(lev)}
                className={cn(
                  'rounded-lg border py-2 text-xs font-semibold transition-colors',
                  leverage === lev
                    ? 'border-brand bg-brand/15 text-brand'
                    : 'border-border bg-bg-surface text-text-muted hover:text-text',
                )}
              >
                {lev}x
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Stop loss"
            type="number"
            step={isIndian ? '0.05' : '0.00001'}
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            placeholder="optional"
          />
          <Input
            label="Take profit"
            type="number"
            step={isIndian ? '0.05' : '0.00001'}
            value={takeProfit}
            onChange={(e) => setTakeProfit(e.target.value)}
            placeholder="optional"
          />
        </div>

        <div className="space-y-1.5 rounded-2xl border border-border bg-bg-elevated p-3 text-xs">
          <Row label="Side" value={side} valueClass={side === 'BUY' ? 'text-bull' : 'text-bear'} />
          <Row
            label="Order price"
            value={price ? `${currencyPrefix}${price.toFixed(digits)}` : '—'}
            mono
          />
          <Row
            label="Notional"
            value={`${currencyPrefix}${notional.toFixed(2)}`}
            mono
          />
          <Row
            label="Required margin"
            value={`${currencyPrefix}${margin.toFixed(2)}`}
            mono
            highlight
          />
        </div>

        <Button
          fullWidth
          size="lg"
          variant={side === 'BUY' ? 'success' : 'destructive'}
          loading={mutation.isPending}
          disabled={!canSubmit}
          onClick={() => mutation.mutate()}
        >
          {!marketOpen
            ? 'Market closed'
            : `Place ${side} ${lots} ${unitLabel} @ ${leverage}x`}
        </Button>
      </div>
    </Modal>
  );
}

function Row({
  label,
  value,
  mono,
  highlight,
  valueClass,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  highlight?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-muted">{label}</span>
      <span
        className={cn(
          mono && 'font-mono tabular-nums',
          highlight && 'font-semibold text-text',
          valueClass,
        )}
      >
        {value}
      </span>
    </div>
  );
}
