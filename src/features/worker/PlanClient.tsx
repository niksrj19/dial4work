'use client';

import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';
import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { useT } from '@/lib/i18n/client';
import { mineKey } from '@/lib/query/mine';

export interface Plan {
  id: number;
  code: string;
  nameEn: string;
  nameHi: string;
  pricePaise: number;
  durationDays: number;
}
export interface Billing {
  paymentsEnabled: boolean;
  activePlan: { planCode: string; nameEn: string; nameHi: string; startsAt: string; endsAt: string } | null;
  paidUntil: string | null;
  freeTotal: number;
  bonusLeads: number;
  freeUsed: number;
  freeLeft: number;
  hasAccess: boolean;
  plans: Plan[];
}
interface MyPayment {
  id: string;
  status: string;
  amountPaise: number;
  createdAt: string;
  paidAt: string | null;
  planEn: string | null;
  planHi: string | null;
  startsAt: string | null;
  endsAt: string | null;
}
interface OrderResponse {
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string;
  plan: { nameEn: string; nameHi: string };
  prefill: { name?: string; email?: string; contact?: string };
}
interface CheckoutSuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', cb: (r: { error: { description?: string } }) => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

/** How long the plan page's data is reused before it is fetched again. */
/** Plan data is never cached: fetched fresh on every visit and dropped when the page closes. */
const NO_CACHE = { staleTime: 0, gcTime: 0, refetchOnMount: 'always' } as const;

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let checkoutScript: Promise<void> | null = null;

/** Razorpay's Checkout script, loaded once and only when the worker taps "Pay". */
function loadCheckout(): Promise<void> {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = CHECKOUT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      checkoutScript = null;
      s.remove();
      reject(new Error('checkout_script'));
    };
    document.body.appendChild(s);
  });
  return checkoutScript;
}

const rupees = (paise: number) => (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });

type Flow =
  | { step: 'idle' }
  | { step: 'opening'; planId: number }
  | { step: 'confirming' }
  | { step: 'done'; until: string }
  | { step: 'message'; tone: 'error' | 'info'; text: string };

/**
 * Worker plan page: free leads left, plans, Razorpay Checkout, payment history.
 * The browser only ever gets the public key id (from the order); the secret stays on the server,
 * which also checks the payment signature before anything is activated.
 */
export function PlanClient({ userId }: { userId: string }) {
  const { t, lang } = useT();
  const client = useQueryClient();
  const billingKey = mineKey(userId, '/workers/me/billing');
  // No cache: every visit shows the skeleton, then fresh numbers (free leads, plan, payments).
  const billing = useQuery({ queryKey: billingKey, queryFn: ({ signal }) => api<Billing>('/workers/me/billing', { signal }), ...NO_CACHE });
  const history = useQuery({
    queryKey: mineKey(userId, '/workers/me/payments'),
    queryFn: ({ signal }) => api<MyPayment[]>('/workers/me/payments', { signal }),
    ...NO_CACHE,
  });
  const [flow, setFlow] = useState<Flow>({ step: 'idle' });
  const failure = useRef<string | null>(null);

  const date = useCallback(
    (iso: string) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    [lang],
  );
  const refresh = useCallback(async () => {
    await client.invalidateQueries({ queryKey: ['mine', userId] });
  }, [client, userId]);

  const confirm = useCallback(
    async (res: CheckoutSuccess) => {
      setFlow({ step: 'confirming' });
      try {
        const out = await api<{ status: 'paid' | 'processing'; billing: Billing }>('/payments/verify', { method: 'POST', body: res });
        client.setQueryData(billingKey, out.billing);
        await refresh();
        if (out.status === 'paid' && out.billing.paidUntil) setFlow({ step: 'done', until: out.billing.paidUntil });
        else setFlow({ step: 'message', tone: 'info', text: t('plan.checkLater') });
      } catch {
        // Never assume success: the server checks with Razorpay on its own and will activate or refund.
        setFlow({ step: 'message', tone: 'info', text: t('plan.checkLater') });
        void refresh();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, refresh, t],
  );

  const pay = useCallback(
    async (plan: Plan) => {
      setFlow({ step: 'opening', planId: plan.id });
      failure.current = null;
      try {
        const [order] = await Promise.all([api<OrderResponse>('/payments/orders', { method: 'POST', body: { planId: plan.id } }), loadCheckout()]);
        if (!window.Razorpay) throw new Error('checkout_script');
        const rzp = new window.Razorpay({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'dial4work',
          description: lang === 'hi' ? order.plan.nameHi : order.plan.nameEn,
          prefill: order.prefill,
          theme: { color: '#c2410c' },
          handler: (res: CheckoutSuccess) => void confirm(res),
          modal: {
            confirm_close: true,
            ondismiss: () =>
              setFlow((f) =>
                f.step === 'confirming' || f.step === 'done'
                  ? f
                  : failure.current
                    ? { step: 'message', tone: 'error', text: t('plan.failed', { reason: failure.current }) }
                    : { step: 'message', tone: 'info', text: t('plan.cancelled') },
              ),
          },
        });
        // Fires on each failed try; the window stays open so the worker can retry another way.
        rzp.on('payment.failed', (r) => {
          failure.current = r.error?.description ?? '—';
        });
        rzp.open();
        setFlow({ step: 'idle' });
      } catch (err) {
        const text = err instanceof ApiError ? err.message : t('plan.scriptError');
        setFlow({ step: 'message', tone: 'error', text });
      }
    },
    [confirm, lang, t],
  );

  if (billing.isError) {
    return (
      <Card>
        <p className="mb-3">{billing.error.message}</p>
        <button className="font-semibold text-brand-700 underline" onClick={() => void billing.refetch()}>{t('common.retry')}</button>
      </Card>
    );
  }
  if (!billing.data) return <PlanSkeleton />;
  const b = billing.data;

  if (!b.paymentsEnabled) {
    return <Card><p>{t('plan.allFree')}</p></Card>;
  }

  const monthly = b.plans.find((p) => p.code === 'monthly');
  const busy = flow.step === 'opening' || flow.step === 'confirming';
  const allowance = b.freeTotal + b.bonusLeads;

  return (
    <div className="flex flex-col gap-5">
      {flow.step === 'done' && <Alert tone="success">{t('plan.success', { date: date(flow.until) })}</Alert>}
      {flow.step === 'confirming' && (
        <Alert tone="info"><span className="inline-flex items-center gap-2"><Spinner /> {t('plan.confirming')}</span></Alert>
      )}
      {flow.step === 'message' && <Alert tone={flow.tone}>{flow.text}</Alert>}
      {!b.hasAccess && flow.step !== 'done' && <Alert>{t('plan.hidden')}</Alert>}

      <Card className="flex flex-col gap-3">
        {b.activePlan ? (
          <>
            <p className="text-lg font-bold">{t('plan.activeTill', { date: date(b.activePlan.endsAt) })}</p>
            {b.paidUntil && b.paidUntil !== b.activePlan.endsAt && <p className="text-sm text-muted">{t('plan.paidUntil', { date: date(b.paidUntil) })}</p>}
            <p className="text-sm text-muted">{t('plan.unlimited')}</p>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{b.freeLeft}</span>
              <span className="text-sm text-muted">{t('plan.freeLeft')}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuemin={0} aria-valuemax={allowance} aria-valuenow={b.freeLeft}>
              <div className={`h-full rounded-full ${b.freeLeft <= 10 ? 'bg-amber-500' : 'bg-brand-600'}`} style={{ width: `${allowance ? (b.freeLeft / allowance) * 100 : 0}%` }} />
            </div>
            <p className="text-sm text-muted">
              {t('plan.freeOf', { n: b.freeTotal })}
              {b.bonusLeads > 0 && <> · {t('plan.bonus', { n: b.bonusLeads })}</>}
            </p>
          </>
        )}
      </Card>

      <section aria-labelledby="choose" className="flex flex-col gap-3">
        <h2 id="choose" className="font-semibold">{t('plan.choose')}</h2>
        {b.plans.map((p) => {
          const saving = monthly && p.durationDays >= 360 ? Math.round((monthly.pricePaise * 12 - p.pricePaise) / 100) : 0;
          const label = p.durationDays >= 360 ? t('plan.yearly', { price: rupees(p.pricePaise) }) : p.durationDays === 30 ? t('plan.monthly', { price: rupees(p.pricePaise) }) : lang === 'hi' ? p.nameHi : p.nameEn;
          return (
            <Card key={p.id} className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{label} {saving > 0 && <Badge tone="success">{t('plan.save', { n: saving })}</Badge>}</p>
                {b.paidUntil && <p className="text-xs text-muted">{t('plan.addsOnTop', { date: date(b.paidUntil) })}</p>}
              </div>
              <Button onClick={() => void pay(p)} disabled={busy}>
                {flow.step === 'opening' && flow.planId === p.id ? t('plan.opening') : t('plan.pay', { price: rupees(p.pricePaise) })}
              </Button>
            </Card>
          );
        })}
        <p className="text-xs text-muted">{t('plan.autoNote')}</p>
        <p className="text-xs text-muted">{t('plan.secure')}</p>
      </section>

      <Link href="/worker/invite" className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm font-semibold text-brand-700">
        {t('wh.invite')} <span aria-hidden>→</span>
      </Link>

      <section aria-labelledby="history" className="flex flex-col gap-2">
        <h2 id="history" className="font-semibold">{t('plan.history')}</h2>
        {!history.data ? (
          <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
        ) : history.data.length === 0 ? (
          <p className="text-sm text-muted">{t('plan.noHistory')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {history.data.map((p) => (
              <li key={p.id}>
                <Card className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">₹{rupees(p.amountPaise)} · {(lang === 'hi' ? p.planHi : p.planEn) ?? ''}</p>
                    <p className="text-xs text-muted">
                      {date(p.createdAt)}
                      {p.status === 'paid' && p.startsAt && p.endsAt && <> · {date(p.startsAt)} – {date(p.endsAt)}</>}
                    </p>
                  </div>
                  <Badge tone={p.status === 'paid' ? 'success' : p.status === 'failed' ? 'warning' : 'neutral'}>
                    {t(`pay.status.${p.status}` as DictKey)}
                  </Badge>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PlanSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <Card className="h-32 animate-pulse"><div className="h-8 w-1/3 rounded bg-stone-200" /><div className="mt-4 h-2 rounded bg-stone-100" /></Card>
      {[0, 1].map((i) => <Card key={i} className="h-20 animate-pulse"><div className="h-4 w-1/2 rounded bg-stone-200" /></Card>)}
    </div>
  );
}
