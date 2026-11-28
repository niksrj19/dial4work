'use client';

import { useState } from 'react';
import { Alert, Badge, Button, Card, Field, Input, cx } from '@/components/ui';
import { useAction } from '@/lib/hooks/useAction';

/** Anything an admin manages here: a country, state, city, area, category or skill. */
export interface AdminRow {
  id: number;
  nameEn: string;
  nameHi: string;
  isActive: boolean;
}

export interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'number';
  required?: boolean;
  maxLength?: number;
  /** Shown under the label, e.g. "auto from English name". */
  hint?: string;
  /** Upper-cases as you type (codes). */
  upper?: boolean;
}

export type Values = Record<string, string>;

/** Small form used both to add a row and to edit one. Values are strings; callers convert. */
function RowForm({ fields, initial, submitLabel, onSubmit, onCancel }: { fields: FieldDef[]; initial?: Values; submitLabel: string; onSubmit: (v: Values) => Promise<void>; onCancel?: () => void }) {
  const blank = Object.fromEntries(fields.map((f) => [f.key, ''])) as Values;
  const [values, setValues] = useState<Values>({ ...blank, ...initial });
  const submit = useAction(async () => {
    await onSubmit(values);
    if (!initial) setValues(blank); // keep the "add" form ready for the next one
  });
  const missing = fields.some((f) => f.required && !values[f.key]?.trim());
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); submit.run(); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint}>
            <Input
              type={f.type === 'number' ? 'number' : 'text'}
              step={f.type === 'number' ? 'any' : undefined}
              value={values[f.key] ?? ''}
              maxLength={f.maxLength}
              placeholder={f.placeholder}
              onChange={(e) => setValues({ ...values, [f.key]: f.upper ? e.target.value.toUpperCase() : e.target.value })}
            />
          </Field>
        ))}
      </div>
      {submit.error && <Alert>{submit.error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" disabled={missing || submit.pending}>{submitLabel}</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

/**
 * One level of the setup tree: a list with Edit / Turn off per row and an "Add" form below.
 * Rows are never deleted — turning one off hides it from the app but keeps workers on it.
 */
export function EntityList<T extends AdminRow>(props: {
  title: string;
  items: T[];
  /** Extra text after the name: a code, slug, number of skills… */
  meta?: (item: T) => string | null;
  selectedId?: number | null;
  onSelect?: (item: T) => void;
  createFields: FieldDef[];
  editFields: FieldDef[];
  toValues: (item: T) => Values;
  onCreate: (v: Values) => Promise<void>;
  onUpdate: (id: number, patch: Record<string, unknown>) => Promise<void>;
  /** Converts edit-form values into the PATCH body. */
  toPatch: (v: Values) => Record<string, unknown>;
  addLabel: string;
  emptyText: string;
  loading?: boolean;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const toggle = useAction(async (item: T) => props.onUpdate(item.id, { isActive: !item.isActive }));

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{props.title} <span className="font-normal text-muted">({props.items.length})</span></h2>
        {!adding && <Button variant="secondary" onClick={() => setAdding(true)}>+ {props.addLabel}</Button>}
      </div>

      {adding && (
        <div className="rounded-xl border border-brand-600 bg-brand-50 p-3">
          <RowForm fields={props.createFields} submitLabel={props.addLabel} onSubmit={props.onCreate} onCancel={() => setAdding(false)} />
        </div>
      )}

      {props.loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : props.items.length === 0 ? (
        <p className="text-sm text-muted">{props.emptyText}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {props.items.map((item) => (
            <li key={item.id} className={cx('flex flex-col gap-2 py-2', props.selectedId === item.id && 'bg-brand-50 -mx-2 rounded-lg px-2')}>
              {editing === item.id ? (
                <RowForm
                  fields={props.editFields}
                  initial={props.toValues(item)}
                  submitLabel="Save"
                  onSubmit={async (v) => { await props.onUpdate(item.id, props.toPatch(v)); setEditing(null); }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!props.onSelect}
                    onClick={() => props.onSelect?.(item)}
                    aria-pressed={props.onSelect ? props.selectedId === item.id : undefined}
                    className="flex min-w-0 flex-1 flex-col items-start text-left disabled:cursor-default"
                  >
                    <span className={cx('font-semibold', !item.isActive && 'text-muted line-through')}>
                      {item.nameEn} <span className="font-normal">· {item.nameHi}</span>
                    </span>
                    {props.meta?.(item) && <span className="text-xs text-muted">{props.meta(item)}</span>}
                  </button>
                  {!item.isActive && <Badge>Off</Badge>}
                  <Button variant="ghost" onClick={() => setEditing(item.id)}>Edit</Button>
                  <Button variant={item.isActive ? 'ghost' : 'secondary'} disabled={toggle.pending} onClick={() => toggle.run(item)}>
                    {item.isActive ? 'Turn off' : 'Turn on'}
                  </Button>
                  {props.onSelect && <span aria-hidden className="text-muted">›</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {toggle.error && <Alert>{toggle.error}</Alert>}
    </Card>
  );
}

/** "Plumbing Works" → "plumbing-works". */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** Trimmed names, plus isActive untouched (toggled separately). */
export const namesPatch = (v: Values) => ({ nameEn: v.nameEn.trim(), nameHi: v.nameHi.trim() });

export const NAME_FIELDS: FieldDef[] = [
  { key: 'nameEn', label: 'Name (English)', required: true, maxLength: 80 },
  { key: 'nameHi', label: 'नाम (हिंदी)', required: true, maxLength: 80 },
];
