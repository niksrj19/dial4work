import { Alert, Badge, Card } from '@/components/ui';
import { ActionButton, SettingRow } from '@/features/admin/AdminButtons';
import { getSession, serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface Settings {
  payments_enabled: boolean;
  payments_mode: 'test' | 'live';
  reveal_daily_limit: number;
  default_search_radius_km: number;
  lead_followup_hours: number;
  rating_prior_mean: number;
  rating_prior_weight: number;
}
interface RazorpayStatus {
  test: { configured: boolean };
  live: { configured: boolean };
}

const EDITABLE: (keyof Settings)[] = ['reveal_daily_limit', 'default_search_radius_km', 'lead_followup_hours', 'rating_prior_weight'];

export default async function AdminSettingsPage() {
  const session = await getSession(); // reads the cookie only
  const isSuper = !!session?.roles.includes('super_admin');
  const [{ t }, settings, razorpay] = await Promise.all([
    getT(),
    serverApi<Settings>('/admin/settings'),
    isSuper ? serverApi<RazorpayStatus>('/admin/integrations/razorpay') : Promise.resolve(null),
  ]);
  const keysReady = razorpay?.[settings.payments_mode].configured;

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
            Mode: <b>{settings.payments_mode}</b> · test keys {razorpay?.test.configured ? '✔' : '✘'} · live keys {razorpay?.live.configured ? '✔' : '✘'}
          </p>
          {!keysReady && <Alert tone="info">Add Razorpay keys for the active mode (PUT /admin/integrations/razorpay/{settings.payments_mode}) before switching payments on.</Alert>}
          <div>
            <ActionButton
              path="/admin/settings/payments_enabled"
              method="PUT"
              body={{ value: !settings.payments_enabled }}
              label={settings.payments_enabled ? 'Switch payments OFF' : 'Switch payments ON'}
              variant={settings.payments_enabled ? 'danger' : 'success'}
              confirmText="Are you sure?"
            />
          </div>
        </Card>
      )}
    </div>
  );
}
