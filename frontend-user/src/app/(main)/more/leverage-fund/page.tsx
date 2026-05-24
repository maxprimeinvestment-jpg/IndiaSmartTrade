'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Calculator, Info, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui';
import { cn } from '@/lib/cn';

const LEVERAGE_TIERS = [10, 25, 50, 100, 200, 400] as const;

export default function LeverageFundPage() {
  const [stake, setStake] = useState('1000');
  const [leverage, setLeverage] = useState<number>(100);

  const numbers = useMemo(() => {
    const stakeN = Math.max(0, Number(stake) || 0);
    const exposure = stakeN * leverage;
    const onePercentMove = exposure * 0.01;
    const tenPipsMove = exposure * 0.001;
    return { stakeN, exposure, onePercentMove, tenPipsMove };
  }, [stake, leverage]);

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Leverage fund</h1>
        <p className="text-xs text-text-muted">
          Understand how leverage amplifies your buying power — and your risk.
        </p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-brand-gradient p-6 text-white shadow-card"
      >
        <div className="flex items-start justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider opacity-80">How it works</p>
            <p className="text-base font-semibold">
              Trade up to <span className="font-mono">400×</span> your stake.
            </p>
            <p className="text-xs opacity-80">
              Leverage lets a small margin control a large position. IndiaSmartTrade locks the margin in your wallet — exposure is multiplied, profit and loss too.
            </p>
          </div>
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 backdrop-blur">
            <Sparkles className="h-6 w-6" />
          </div>
        </div>
      </motion.div>

      <div className="rounded-3xl border border-border bg-bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <Calculator className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-semibold">Exposure calculator</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Margin (your stake)"
            type="number"
            min="0"
            value={stake}
            onChange={(e) => setStake(e.target.value)}
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Leverage</label>
            <div className="flex flex-wrap gap-1.5">
              {LEVERAGE_TIERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLeverage(l)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    leverage === l
                      ? 'border-brand bg-brand text-white'
                      : 'border-border bg-bg-elevated text-text-muted hover:border-brand/40',
                  )}
                >
                  {l}×
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Tile label="Total exposure" value={numbers.exposure.toFixed(2)} icon={TrendingUp} tone="brand" />
          <Tile
            label="Effective multiplier"
            value={`${leverage}×`}
            icon={Sparkles}
            tone="brand"
          />
          <Tile
            label="Profit on +1% move"
            value={`+${numbers.onePercentMove.toFixed(2)}`}
            icon={TrendingUp}
            tone="up"
          />
          <Tile
            label="Loss on −1% move"
            value={`−${numbers.onePercentMove.toFixed(2)}`}
            icon={ShieldAlert}
            tone="down"
          />
        </div>
        <p className="mt-3 text-[11px] text-text-muted">
          A 0.1% (10 pip) move ≈{' '}
          <span className="font-mono text-text">{numbers.tenPipsMove.toFixed(2)}</span> at the chosen leverage. Real moves are larger and faster — size positions accordingly.
        </p>
      </div>

      <div className="space-y-3">
        <Info className="h-4 w-4 text-text-muted" />
        <Tip title="Margin lock">
          Opening a position locks <em>margin = lots × contractSize × price ÷ leverage</em>. The locked amount is reserved from free margin until the trade is closed.
        </Tip>
        <Tip title="Margin call & liquidation">
          If your equity ÷ used margin (margin level) drops below the platform threshold, positions are auto-closed to prevent your wallet going negative.
        </Tip>
        <Tip title="Stop-loss is non-optional">
          Higher leverage means the price doesn&apos;t have to move much to wipe your margin. Always set a stop-loss in the trade ticket.
        </Tip>
      </div>
    </section>
  );
}

function Tile({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof TrendingUp;
  tone: 'up' | 'down' | 'brand';
}) {
  return (
    <div className="rounded-2xl border border-border bg-bg-elevated p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wide text-text-muted">{label}</span>
        <Icon
          className={cn(
            'h-3.5 w-3.5',
            tone === 'up' ? 'text-bull' : tone === 'down' ? 'text-bear' : 'text-brand',
          )}
        />
      </div>
      <p
        className={cn(
          'mt-1.5 font-mono text-lg font-bold tabular-nums',
          tone === 'up' ? 'text-bull' : tone === 'down' ? 'text-bear' : '',
        )}
      >
        {value}
      </p>
    </div>
  );
}

function Tip({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-bg-surface p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-text-muted">{children}</p>
    </div>
  );
}
