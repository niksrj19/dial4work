'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert, Card, Chip, Field, Select } from '@/components/ui';
import { api } from '@/lib/api/client';
import { AdminRow, EntityList, FieldDef, NAME_FIELDS, namesPatch, Values } from './EntityList';
import { refreshPublicData } from './refresh';

export interface AdminCountry extends AdminRow { code: string }
interface AdminState extends AdminRow { code: string; countryId: number }
interface AdminCity extends AdminRow { stateId: number }
interface AdminArea extends AdminRow { cityId: number; location: { coordinates: [number, number] } | null }

type Tab = 'countries' | 'states' | 'cities' | 'areas';
const TABS: { key: Tab; label: string }[] = [
  { key: 'countries', label: 'Countries' },
  { key: 'states', label: 'States' },
  { key: 'cities', label: 'Cities' },
  { key: 'areas', label: 'Areas' },
];

const AREA_FIELDS: FieldDef[] = [
  ...NAME_FIELDS.map((f) => ({ ...f, maxLength: 120 })),
  { key: 'lat', label: 'Latitude', type: 'number', placeholder: '26.4499', hint: '(optional, for distance)' },
  { key: 'lng', label: 'Longitude', type: 'number', placeholder: '74.6399' },
];

const names = (v: Values) => ({ nameEn: v.nameEn.trim(), nameHi: v.nameHi.trim() });
const coords = (v: Values) => (v.lat && v.lng ? { lat: Number(v.lat), lng: Number(v.lng) } : {});
const nameValues = (r: AdminRow): Values => ({ nameEn: r.nameEn, nameHi: r.nameHi });
const label = (r: AdminRow) => `${r.nameEn} · ${r.nameHi}${r.isActive ? '' : ' (off)'}`;

/** A labelled dropdown of parent rows ("Select state"). */
function ParentSelect<T extends AdminRow>(props: { label: string; items: T[]; value: number | null; onChange: (id: number | null) => void; placeholder: string }) {
  return (
    <Field label={props.label}>
      <Select value={props.value ?? ''} onChange={(e) => props.onChange(e.target.value ? Number(e.target.value) : null)}>
        <option value="">{props.placeholder}</option>
        {props.items.map((i) => (
          <option key={i.id} value={i.id}>{label(i)}</option>
        ))}
      </Select>
    </Field>
  );
}

/**
 * Locations are a chain: a state belongs to a country, a city to a state, an area to a city.
 * Each tab asks for the parents first (State → City → Area), then lists and adds rows inside them.
 * With a single country (India) or a single state, those are picked for you.
 */
export function LocationsAdmin({ initialCountries }: { initialCountries: AdminCountry[] }) {
  const [tab, setTab] = useState<Tab>(initialCountries.length ? 'cities' : 'countries');
  const [countries, setCountries] = useState(initialCountries);
  const [countryId, setCountryId] = useState<number | null>(initialCountries.length === 1 ? initialCountries[0].id : null);
  const [states, setStates] = useState<AdminState[]>([]);
  const [stateId, setStateId] = useState<number | null>(null);
  const [cities, setCities] = useState<AdminCity[]>([]);
  const [cityId, setCityId] = useState<number | null>(null);
  const [areas, setAreas] = useState<AdminArea[]>([]);
  const [loading, setLoading] = useState<Tab | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async <T,>(level: Tab, path: string): Promise<T[]> => {
    setLoading(level);
    setError(null);
    try {
      return await api<T[]>(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load');
      return [];
    } finally {
      setLoading(null);
    }
  }, []);

  const loadCountries = useCallback(async () => setCountries(await fetchList<AdminCountry>('countries', '/admin/locations/countries')), [fetchList]);
  const loadStates = useCallback(async (id: number) => {
    const rows = await fetchList<AdminState>('states', `/admin/locations/states?countryId=${id}`);
    setStates(rows);
    return rows;
  }, [fetchList]);
  const loadCities = useCallback(async (id: number) => {
    const rows = await fetchList<AdminCity>('cities', `/admin/locations/states/${id}/cities`);
    setCities(rows);
    return rows;
  }, [fetchList]);
  const loadAreas = useCallback(async (id: number) => setAreas(await fetchList<AdminArea>('areas', `/admin/locations/cities/${id}/areas`)), [fetchList]);

  // Parent changes cascade down; a single choice is picked automatically.
  useEffect(() => {
    setStates([]);
    setStateId(null);
    if (countryId) void loadStates(countryId).then((rows) => rows.length === 1 && setStateId(rows[0].id));
  }, [countryId, loadStates]);
  useEffect(() => {
    setCities([]);
    setCityId(null);
    if (stateId) void loadCities(stateId);
  }, [stateId, loadCities]);
  useEffect(() => {
    setAreas([]);
    if (cityId) void loadAreas(cityId);
  }, [cityId, loadAreas]);

  /** Every write: call the API, reload that list, and clear the app's cached location lists. */
  const write = async (path: string, method: 'POST' | 'PATCH', body: unknown, reload: () => Promise<unknown>) => {
    await api(path, { method, body });
    await Promise.all([reload(), refreshPublicData('locations')]);
  };

  const country = countries.find((c) => c.id === countryId);
  const state = states.find((s) => s.id === stateId);
  const city = cities.find((c) => c.id === cityId);
  const showCountryPicker = countries.length !== 1;

  const countryPicker = showCountryPicker && (
    <ParentSelect label="Country" items={countries} value={countryId} onChange={setCountryId} placeholder="Select country" />
  );
  const statePicker = (
    <ParentSelect label="State" items={states} value={stateId} onChange={setStateId} placeholder={countryId ? 'Select state' : 'Select country first'} />
  );
  const cityPicker = (
    <ParentSelect label="City" items={cities} value={cityId} onChange={setCityId} placeholder={stateId ? 'Select city' : 'Select state first'} />
  );
  const need = (what: string) => <Card><p className="text-sm text-muted">{what}</p></Card>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <Chip key={t.key} role="tab" aria-selected={tab === t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</Chip>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}

      {tab === 'countries' && (
        <EntityList<AdminCountry>
          title="Countries"
          items={countries}
          meta={(c) => c.code}
          onSelect={(c) => { setCountryId(c.id); setTab('states'); }}
          createFields={[{ key: 'code', label: 'Code', placeholder: 'IN', required: true, maxLength: 3, upper: true, hint: '(ISO, 2–3 letters)' }, ...NAME_FIELDS]}
          editFields={NAME_FIELDS}
          toValues={nameValues}
          toPatch={namesPatch}
          onCreate={(v) => write('/admin/locations/countries', 'POST', { code: v.code.trim(), ...names(v) }, loadCountries)}
          onUpdate={(id, patch) => write(`/admin/locations/countries/${id}`, 'PATCH', patch, loadCountries)}
          addLabel="Add country"
          emptyText="No countries yet. Add India (IN · India · भारत) to start."
          loading={loading === 'countries'}
        />
      )}

      {tab === 'states' && (
        <>
          {showCountryPicker && <Card className="grid gap-3 sm:grid-cols-3">{countryPicker}</Card>}
          {!country ? need('Select a country to see and add its states.') : (
            <EntityList<AdminState>
              title={`States in ${country.nameEn}`}
              items={states}
              meta={(s) => s.code}
              onSelect={(s) => { setStateId(s.id); setTab('cities'); }}
              createFields={[{ key: 'code', label: 'Code', placeholder: 'RJ', required: true, maxLength: 8, upper: true }, ...NAME_FIELDS]}
              editFields={NAME_FIELDS}
              toValues={nameValues}
              toPatch={namesPatch}
              onCreate={(v) => write('/admin/locations/states', 'POST', { countryId: country.id, code: v.code.trim(), ...names(v) }, () => loadStates(country.id))}
              onUpdate={(id, patch) => write(`/admin/locations/states/${id}`, 'PATCH', patch, () => loadStates(country.id))}
              addLabel={`Add state in ${country.nameEn}`}
              emptyText="No states yet."
              loading={loading === 'states'}
            />
          )}
        </>
      )}

      {tab === 'cities' && (
        <>
          <Card className="grid gap-3 sm:grid-cols-3">{countryPicker}{statePicker}</Card>
          {!state ? need('Select a state to see and add its cities.') : (
            <EntityList<AdminCity>
              title={`Cities in ${state.nameEn}`}
              items={cities}
              onSelect={(c) => { setCityId(c.id); setTab('areas'); }}
              createFields={NAME_FIELDS}
              editFields={NAME_FIELDS}
              toValues={nameValues}
              toPatch={namesPatch}
              onCreate={(v) => write('/admin/locations/cities', 'POST', { stateId: state.id, ...names(v) }, () => loadCities(state.id))}
              onUpdate={(id, patch) => write(`/admin/locations/cities/${id}`, 'PATCH', patch, () => loadCities(state.id))}
              addLabel={`Add city in ${state.nameEn}`}
              emptyText="No cities yet."
              loading={loading === 'cities'}
            />
          )}
        </>
      )}

      {tab === 'areas' && (
        <>
          <Card className="grid gap-3 sm:grid-cols-3">{countryPicker}{statePicker}{cityPicker}</Card>
          {!city ? need(state ? 'Select a city to see and add its areas.' : 'Select a state, then a city, to see and add its areas.') : (
            <EntityList<AdminArea>
              title={`Areas in ${city.nameEn}`}
              items={areas}
              meta={(a) => (a.location ? `${a.location.coordinates[1].toFixed(4)}, ${a.location.coordinates[0].toFixed(4)}` : 'no map point yet')}
              createFields={AREA_FIELDS}
              editFields={AREA_FIELDS}
              toValues={(a) => ({ ...nameValues(a), lat: a.location ? String(a.location.coordinates[1]) : '', lng: a.location ? String(a.location.coordinates[0]) : '' })}
              toPatch={(v) => ({ ...namesPatch(v), ...coords(v) })}
              onCreate={(v) => write('/admin/locations/areas', 'POST', { cityId: city.id, ...names(v), ...coords(v) }, () => loadAreas(city.id))}
              onUpdate={(id, patch) => write(`/admin/locations/areas/${id}`, 'PATCH', patch, () => loadAreas(city.id))}
              addLabel={`Add area in ${city.nameEn}`}
              emptyText="No areas yet — workers in this city need at least one."
              loading={loading === 'areas'}
            />
          )}
        </>
      )}
    </div>
  );
}
