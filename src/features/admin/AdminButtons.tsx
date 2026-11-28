'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button, Field, Input, Select } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';

/**
 * Generic "call this endpoint, then refresh" button for admin actions. Client-rendered pages pass
 * onDone to reload their own data; otherwise the server-rendered page is refreshed.
 */
export function ActionButton({ path, method = 'POST', body, label, variant = 'secondary', confirmText, onDone }: { path: string; method?: string; body?: unknown; label: string; variant?: 'primary' | 'secondary' | 'danger' | 'success'; confirmText?: string; onDone?: () => void }) {
  const router = useRouter();
  const action = useAction(async () => {
    if (confirmText && !window.confirm(confirmText)) return;
    await api(path, { method, body });
    if (onDone) onDone();
    else router.refresh();
  });
  return (
    <span className="inline-flex flex-col gap-1">
      <Button variant={variant} disabled={action.pending} onClick={() => action.run()}>{label}</Button>
      {action.error && <span className="text-xs text-red-700">{action.error}</span>}
    </span>
  );
}

/** One editable number setting. Server validates the range and who may change it. */
export function SettingRow({ settingKey, value }: { settingKey: string; value: number }) {
  const { t } = useT();
  const router = useRouter();
  const [v, setV] = useState(String(value));
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    await api(`/admin/settings/${settingKey}`, { method: 'PUT', body: { value: Number(v) } });
    setSaved(true);
    router.refresh();
  });
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <div className="flex-1">
        <Field label={settingKey}>
          <Input type="number" value={v} onChange={(e) => { setV(e.target.value); setSaved(false); }} />
        </Field>
      </div>
      <Button type="submit" disabled={save.pending}>{saved ? t('admin.saved') : t('common.save')}</Button>
      {save.error && <span className="text-xs text-red-700">{save.error}</span>}
    </form>
  );
}

export function CreateCodeForm({ onDone }: { onDone?: () => void } = {}) {
  const { t } = useT();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [type, setType] = useState<'campaign' | 'agent'>('campaign');
  const [channel, setChannel] = useState('poster');
  const [label, setLabel] = useState('');
  const create = useAction(async () => {
    await api('/admin/referral-codes', { method: 'POST', body: { code, type, channel, ...(label && { label }) } });
    setCode('');
    setLabel('');
    if (onDone) onDone();
    else router.refresh();
  });
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.run(); }}>
      <Field label="Code"><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="AJMER-POSTER-1" pattern="[A-Za-z0-9-]{3,32}" required /></Field>
      <Field label="Label"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Vaishali Nagar posters" /></Field>
      <Field label="Type">
        <Select value={type} onChange={(e) => setType(e.target.value as 'campaign' | 'agent')}>
          <option value="campaign">campaign</option>
          <option value="agent">agent</option>
        </Select>
      </Field>
      <Field label="Channel">
        <Select value={channel} onChange={(e) => setChannel(e.target.value)}>
          {['poster', 'whatsapp', 'field_agent', 'social', 'partner', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Field>
      {create.error && <div className="sm:col-span-2"><Alert>{create.error}</Alert></div>}
      <Button type="submit" className="sm:col-span-2" disabled={create.pending}>{t('admin.createCode')}</Button>
    </form>
  );
}
