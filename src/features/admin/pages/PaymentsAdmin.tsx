'use client';

import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Chip, Field, Input } from '@/components/ui';
import { LoadError, Pager, Refreshing, Skeleton } from '@/features/admin/ListParts';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useApi, useUrlState } from '@/lib/hooks/useApi';

interface Row {
  id: string;
  status: string;
  amountPaise: number;
  createdAt: string;
  paidAt: string | null;
  orderId: string;
  razorpayPaymentId: string | null;
  checkAttempts: number;
  lastError: string | null;
  workerId: string;
  workerName: string | null;
  workerPhone: string | null;
  planCode: string | null;
}
interface Summary {
  collectedPaise: number;
  refundedPaise: number;
  counts: Record<string, number>;
  mode: 'test' | 'live' | null;
}
interface PageData {
  items: Row[];
  total: number;
  summary: Summary;
}
interface Detail {
  payment: Record<string, unknown> & { status: string; refund_reason: string | null };
  events: { type: string; source: string; detail: Record<string, unknown> | null; createdAt: string }[];
}

const STATUSES = ['review', 'paid', 'created', 'failed', 'expired', 'refund_pending', 'refunded'];
const TONE: Record<string, 'success' | 'warning' | 'neutral' | 'brand'> = { paid: 'success', review: 'warning', failed: 'warning', refund_pending: 'brand', refunded: 'neutral' };
const LIMIT = 25;
const rupees = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Payments for staff. "Being checked" (review) comes first: money may have been taken but the
 * plan didn't start — check again with Razorpay or refund. Refunds are ops/super admin only.
 */
export function PaymentsAdmin({ canAct }: { canAct: boolean }) {
  const url = useUrlState();
  const status = STATUSES.includes(url.get('status') ?? '') ? url.get('status')! : undefined;
  const offset = Math.max(0, Number(url.get('offset')) || 0);
  const [q, setQ] = useState(url.get('q') ?? '');
  const [query, setQuery] = useState(url.get('q') ?? '');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      const next = q.trim().length >= 2 ? q.trim() : '';
      if (next !== query) {
        setQuery(next);
        url.set({ q: next, offset: undefined });
      }
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (status) params.set('status', status);
  if (query) params.set('q', query);
  const { data, error, loading, reload } = useApi<PageData>(`/admin/payments?${params}`);
  const s = data?.summary;

  return (
    <div className="flex flex-col gap-4">
      {s && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Collected" value={rupees(s.collectedPaise)} />
          <Tile label="Paid payments" value={String(s.counts.paid ?? 0)} />
          <Tile label="Failed / expired" value={`${s.counts.failed ?? 0} / ${s.counts.expired ?? 0}`} />
          <Tile label="Refunded" value={rupees(s.refundedPaise)} />
        </div>
      )}
      {s && s.mode === null && <Alert>Razorpay keys are missing in the server .env — payments cannot run.</Alert>}
      {s?.mode === 'test' && <Alert tone="info">Razorpay TEST mode — no real money moves.</Alert>}
      {s && (s.counts.review ?? 0) > 0 && (
        <Alert>{s.counts.review} payment(s) need a look: money may have been taken but the plan did not start.</Alert>
      )}

      <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search worker name, phone, order or payment id" aria-label="Search payments" />
      <div className="flex flex-wrap gap-2">
        <Chip active={!status} onClick={() => url.set({ status: undefined, offset: undefined })}>all</Chip>
        {STATUSES.map((st) => (
          <Chip key={st} active={status === st} onClick={() => url.set({ status: st, offset: undefined })}>
            {st} {s ? `(${s.counts[st] ?? 0})` : ''}
          </Chip>
        ))}
      </div>

      {error && <LoadError message={error} onRetry={reload} />}
      {!data && !error && <Skeleton rows={8} />}
      {data && (
        <>
          <Refreshing on={loading} />
          <Pager total={data.total} limit={LIMIT} offset={offset} loading={loading} onChange={(o) => url.set({ offset: o })} />
          {data.items.length === 0 ? (
            <p className="text-sm text-muted">No payments match.</p>
          ) : (
            <ul className={`flex flex-col gap-2 ${loading ? 'opacity-60' : ''}`}>
              {data.items.map((p) => (
                <li key={p.id}>
                  <Card className="flex flex-col gap-2">
                    <button className="flex flex-wrap items-center gap-3 text-left" onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id}>
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{rupees(p.amountPaise)} · {p.planCode ?? '—'}</span>{' '}
                        <span className="text-muted">{p.workerName ?? '—'} {p.workerPhone ?? ''}</span>
                        <span className="block text-xs text-muted">
                          {when(p.createdAt)} · {p.orderId}
                          {p.lastError && <> · <span className="text-red-700">{p.lastError}</span></>}
                        </span>
                      </span>
                      <Badge tone={TONE[p.status] ?? 'neutral'}>{p.status}</Badge>
                    </button>
                    {open === p.id && <PaymentDetail id={p.id} canAct={canAct} onChanged={reload} />}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Card>
  );
}

function PaymentDetail({ id, canAct, onChanged }: { id: string; canAct: boolean; onChanged: () => void }) {
  const { data, error, reload } = useApi<Detail>(`/admin/payments/${id}`);
  const [reason, setReason] = useState('');
  const [showRefund, setShowRefund] = useState(false);
  const after = (d: Detail) => {
    void d;
    reload();
    onChanged();
  };
  const recheck = useAction(async () => after(await api<Detail>(`/admin/payments/${id}/recheck`, { method: 'POST' })));
  const refund = useAction(async () => {
    if (!window.confirm('Refund the full amount to the worker? This cannot be undone.')) return;
    after(await api<Detail>(`/admin/payments/${id}/refund`, { method: 'POST', body: { reason } }));
    setShowRefund(false);
  });

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <div className="h-16 animate-pulse rounded bg-slate-100" />;
  const p = data.payment;
  const st = p.status;
  const canRecheck = ['created', 'review', 'failed', 'expired', 'refund_pending'].includes(st);
  const canRefund = (st === 'paid' || st === 'review') && !!p.razorpay_payment_id;

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 text-sm">
      <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        <Info k="Razorpay payment" v={p.razorpay_payment_id} />
        <Info k="Checks with Razorpay" v={`${p.check_attempts} of 3`} />
        <Info k="Plan" v={p.starts_at ? `${new Date(String(p.starts_at)).toLocaleDateString('en-IN')} → ${new Date(String(p.ends_at)).toLocaleDateString('en-IN')} (${p.subscription_status})` : (p.subscription_status as string)} />
        <Info k="Paid at" v={p.paid_at ? when(String(p.paid_at)) : null} />
        {p.refund_id ? <Info k="Refund" v={`${p.refund_id} · ${p.refund_reason ?? ''}`} /> : null}
      </dl>
      <ol className="flex flex-col gap-1 rounded-xl bg-slate-50 p-3 text-xs">
        {data.events.map((e, i) => (
          <li key={i}>
            <span className="text-muted">{when(e.createdAt)}</span> <b>{e.type}</b> <span className="text-muted">via {e.source}</span>
            {e.detail && Object.keys(e.detail).length > 0 && <span className="text-muted"> · {JSON.stringify(e.detail)}</span>}
          </li>
        ))}
      </ol>
      {canAct && (canRecheck || canRefund) && (
        <div className="flex flex-wrap items-start gap-2">
          {canRecheck && <Button variant="secondary" disabled={recheck.pending} onClick={() => recheck.run()}>{recheck.pending ? 'Checking…' : 'Check again with Razorpay'}</Button>}
          {canRefund && !showRefund && <Button variant="danger" onClick={() => setShowRefund(true)}>Refund…</Button>}
        </div>
      )}
      {showRefund && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); refund.run(); }}>
          <Field label="Reason (saved in the audit log)">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} maxLength={300} required placeholder="Money taken but plan did not start" />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" disabled={refund.pending}>Refund {rupees(Number(p.amount_paise))}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowRefund(false)}>Cancel</Button>
          </div>
        </form>
      )}
      {(recheck.error || refund.error) && <Alert>{recheck.error ?? refund.error}</Alert>}
    </div>
  );
}

function Info({ k, v }: { k: string; v: unknown }) {
  return (
    <div className="flex gap-2">
      <dt className="text-muted">{k}:</dt>
      <dd className="break-all">{v ? String(v) : '—'}</dd>
    </div>
  );
}
