import { Alert, Badge, Card } from '@/components/ui';
import { ActionButton, SettingRow } from '@/features/admin/AdminButtons';
import { getSession, serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface Settings {
  payments_enabled: boolean;
  free_leads_total: number;
  referral_bonus_leads: number;
  reveal_daily_limit: number;
  default_search_radius_km: number;
  lead_followup_hours: number;
  rating_prior_mean: number;
  rating_prior_weight: number;
}

const EDITABLE: (keyof Settings)[] = ['reveal_daily_limit', 'default_search_radius_km', 'lead_followup_hours', 'rating_prior_weight', 'referral_bonus_leads'];

/** Razorpay keys are never entered here: they live only in the server's .env. */
export default async function AdminSettingsPage() {
  const session = await getSession(); // reads the cookie only
  const isSuper = !!session?.roles.includes('super_admin');
  const [{ t }, settings, payments] = await Promise.all([
    getT(),
    serverApi<Settings>('/admin/settings'),
    isSuper ? serverApi<{ summary: { mode: 'test' | 'live' | null } }>('/admin/payments?limit=1') : Promise.resolve(null),
  ]);
  const mode = payments?.summary.mode ?? null;

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        {EDITABLE.map((k) => <SettingRow key={k} settingKey={k} value={settings[k] as number} />)}
      </Card>

      {isSuper && (
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Payments (Razorpay)</h2>
            <Badge tone={settings.payments_enabled ? 'success' : 'neutral'}>{settings.payments_enabled ? t('admin.paymentsOn') : t('admin.paymentsOff')}</Badge>
          </div>
          <p className="text-sm text-muted">
            Keys (server .env): {mode ? <b>ready · {mode} mode</b> : <b>missing</b>}. Price plans: ₹25 / 30 days, ₹250 / year.
          </p>
          {!mode && <Alert tone="info">Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET to the server .env and restart the API before switching payments on.</Alert>}
          <SettingRow settingKey="free_leads_total" value={settings.free_leads_total} />
          <p className="text-xs text-muted">Free leads every worker gets once (lifetime). Each referral that goes live adds referral_bonus_leads.</p>
          <div>
            <ActionButton
              path="/admin/settings/payments_enabled"
              method="PUT"
              body={{ value: !settings.payments_enabled }}
              label={settings.payments_enabled ? 'Switch payments OFF' : 'Switch payments ON'}
              variant={settings.payments_enabled ? 'danger' : 'success'}
              confirmText={settings.payments_enabled ? 'Switch payments off? Everything becomes free again.' : 'Switch payments on? Workers past their free leads will be hidden until they buy a plan.'}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
