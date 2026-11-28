'use client';

import { useState } from 'react';
import { Alert, Button, Card, Chip, Input } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { AdminRow, EntityList, FieldDef, NAME_FIELDS, namesPatch, slugify, Values } from './EntityList';
import { refreshPublicData } from './refresh';

export interface AdminSkill extends AdminRow { slug: string; categoryId: number; synonyms: string[] }
export interface AdminCategory extends AdminRow { slug: string; icon: string | null; sortOrder: number; skills: AdminSkill[] }

const SLUG: FieldDef = { key: 'slug', label: 'Slug', placeholder: 'auto from English name', maxLength: 60, hint: '(a-z, 0-9, -)' };

const CATEGORY_EDIT: FieldDef[] = [
  ...NAME_FIELDS,
  { key: 'icon', label: 'Icon', placeholder: 'droplet', maxLength: 60, hint: '(optional)' },
  { key: 'sortOrder', label: 'Order', type: 'number', placeholder: '0', hint: '(smaller shows first)' },
];

/** Categories (home tiles) → skills (what workers pick and customers search) → search words. */
export function CatalogAdmin({ initial }: { initial: AdminCategory[] }) {
  const [categories, setCategories] = useState(initial);
  const [selectedId, setSelectedId] = useState<number | null>(initial[0]?.id ?? null);
  const selected = categories.find((c) => c.id === selectedId) ?? categories[0] ?? null;

  const reload = async () => {
    setCategories(await api<AdminCategory[]>('/admin/categories'));
  };
  const write = async (path: string, method: 'POST' | 'PATCH', body: unknown) => {
    await api(path, { method, body });
    await Promise.all([reload(), refreshPublicData('catalog')]);
  };

  return (
    <div className="flex flex-col gap-4">
      {categories.length === 0 && <Alert tone="info">Add a category (e.g. Plumbing · प्लंबिंग), then the skills inside it. A category shows in the app once it has an active skill.</Alert>}

      <EntityList<AdminCategory>
        title="Categories"
        items={categories}
        meta={(c) => `${c.slug} · ${c.skills.filter((s) => s.isActive).length} active skills · order ${c.sortOrder}`}
        selectedId={selected?.id}
        onSelect={(c) => setSelectedId(c.id)}
        createFields={[...NAME_FIELDS, SLUG, ...CATEGORY_EDIT.slice(2)]}
        editFields={CATEGORY_EDIT}
        toValues={(c) => ({ nameEn: c.nameEn, nameHi: c.nameHi, icon: c.icon ?? '', sortOrder: String(c.sortOrder) })}
        toPatch={(v) => ({ ...namesPatch(v), ...(v.icon.trim() && { icon: v.icon.trim() }), ...(v.sortOrder !== '' && { sortOrder: Math.trunc(Number(v.sortOrder)) }) })}
        onCreate={async (v) => {
          await write('/admin/categories', 'POST', {
            slug: v.slug.trim() || slugify(v.nameEn),
            nameEn: v.nameEn.trim(),
            nameHi: v.nameHi.trim(),
            ...(v.icon.trim() && { icon: v.icon.trim() }),
            ...(v.sortOrder !== '' && { sortOrder: Math.trunc(Number(v.sortOrder)) }),
          });
        }}
        onUpdate={(id, patch) => write(`/admin/categories/${id}`, 'PATCH', patch)}
        addLabel="Add category"
        emptyText="No categories yet."
      />

      {selected && (
        <EntityList<AdminSkill>
          title={`Skills in ${selected.nameEn}`}
          items={selected.skills}
          meta={(s) => s.slug}
          createFields={[...NAME_FIELDS, SLUG]}
          editFields={NAME_FIELDS}
          toValues={(s) => ({ nameEn: s.nameEn, nameHi: s.nameHi })}
          toPatch={namesPatch}
          onCreate={(v: Values) =>
            write('/admin/skills', 'POST', { categoryId: selected.id, slug: v.slug.trim() || slugify(v.nameEn), nameEn: v.nameEn.trim(), nameHi: v.nameHi.trim() })
          }
          onUpdate={(id, patch) => write(`/admin/skills/${id}`, 'PATCH', patch)}
          addLabel="Add skill"
          emptyText="No skills yet — workers can't pick this category until it has one."
        />
      )}

      {selected && selected.skills.length > 0 && <SearchWords skills={selected.skills} onAdd={(id, term) => write(`/admin/skills/${id}/synonyms`, 'POST', { term })} />}
    </div>
  );
}

/** Extra words people type for a skill: "nal wala", "प्लंबर", "plumbr". */
function SearchWords({ skills, onAdd }: { skills: AdminSkill[]; onAdd: (skillId: number, term: string) => Promise<void> }) {
  const [skillId, setSkillId] = useState(skills[0].id);
  const [term, setTerm] = useState('');
  const skill = skills.find((s) => s.id === skillId) ?? skills[0];
  const add = useAction(async () => {
    await onAdd(skill.id, term.trim());
    setTerm('');
  });
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-semibold">Search words</h2>
      <p className="text-sm text-muted">Other ways people type a skill — Hinglish, Hindi, common spellings. Search matches these too.</p>
      <div className="flex flex-wrap gap-2">
        {skills.map((s) => (
          <Chip key={s.id} active={s.id === skill.id} onClick={() => setSkillId(s.id)}>{s.nameEn}</Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {skill.synonyms.length === 0 ? <span className="text-sm text-muted">None yet.</span> : skill.synonyms.map((w) => (
          <span key={w} className="rounded-full bg-stone-100 px-3 py-1 text-sm">{w}</span>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
        <Input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={80} placeholder="nal wala" aria-label="New search word" />
        <Button type="submit" disabled={!term.trim() || add.pending}>Add</Button>
      </form>
      {add.error && <Alert>{add.error}</Alert>}
    </Card>
  );
}
