'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import type { Quote } from '@shared/market';

const LEVERAGES = [1, 5, 10, 20, 50, 100, 200, 400] as const;

export function TradeModal({
  open,
  onClose,
  symbol,
  quote,
}: {
  open: boolean;
  onClose: () => void;
  symbol: string;
  quote?: Quote;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [lots, setLots] = useState('0.10');
  const [leverage, setLeverage] = useState<number>(100);
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');

  useEffect(() => {
    if (open) {
      setSide('BUY');
      setLots('0.10');
      setLeverage(100);
      setStopLoss('');
      setTakeProfit('');
    }
  }, [open]);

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
  const margin = price ? (lotsNum * price) / leverage : 0;
  const notional = price ? lotsNum * price : 0;

  const adjustLots = (delta: number) => {
    const next = Math.max(0.01, Number((lotsNum + delta).toFixed(2)));
    setLots(next.toFixed(2));
  };

  return (
    <Modal open={open} onClose={onClose} title={symbol} size="md">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-bg-elevated p-3">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-text-muted">Bid</p>
            <p className="font-mono text-base font-semibold text-bear tabular-nums">
              {quote?.bid.toFixed(5) ?? '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-text-muted">Ask</p>
            <p className="font-mono text-base font-semibold text-bull tabular-nums">
              {quote?.ask.toFixed(5) ?? '—'}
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
          <label className="mb-1.5 block text-xs font-medium text-text-muted">Lots</label>
          <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-bg-surface">
            <button
              type="button"
              onClick={() => adjustLots(-0.01)}
              className="grid w-11 place-items-center text-text-muted hover:bg-bg-elevated hover:text-text"
              aria-label="Decrease lots"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={lots}
              onChange={(e) => setLots(e.target.value)}
              className="flex-1 bg-transparent text-center font-mono text-sm tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => adjustLots(0.01)}
              className="grid w-11 place-items-center text-text-muted hover:bg-bg-elevated hover:text-text"
              aria-label="Increase lots"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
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
            step="0.00001"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            placeholder="optional"
          />
          <Input
            label="Take profit"
            type="number"
            step="0.00001"
            value={takeProfit}
            onChange={(e) => setTakeProfit(e.target.value)}
            placeholder="optional"
          />
        </div>

        <div className="space-y-1.5 rounded-2xl border border-border bg-bg-elevated p-3 text-xs">
          <Row label="Side" value={side} valueClass={side === 'BUY' ? 'text-bull' : 'text-bear'} />
          <Row label="Order price" value={price?.toFixed(5) ?? '—'} mono />
          <Row label="Notional" value={notional.toFixed(2)} mono />
          <Row label="Required margin" value={margin.toFixed(2)} mono highlight />
        </div>

        <Button
          fullWidth
          size="lg"
          variant={side === 'BUY' ? 'success' : 'destructive'}
          loading={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          Place {side} {lots} lots @ {leverage}x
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
