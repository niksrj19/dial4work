'use client';

import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui';
import { api } from '@/lib/api/client';
import { AdminRow, EntityList, FieldDef, NAME_FIELDS, namesPatch, Values } from './EntityList';
import { refreshPublicData } from './refresh';

export interface AdminCountry extends AdminRow { code: string }
interface AdminState extends AdminRow { code: string; countryId: number }
interface AdminCity extends AdminRow { stateId: number }
interface AdminArea extends AdminRow { cityId: number; location: { coordinates: [number, number] } | null }

const LAT_LNG: FieldDef[] = [
  { key: 'lat', label: 'Latitude', type: 'number', placeholder: '26.4499', hint: '(optional, for distance)' },
  { key: 'lng', label: 'Longitude', type: 'number', placeholder: '74.6399' },
];

const names = (v: Values) => ({ nameEn: v.nameEn.trim(), nameHi: v.nameHi.trim() });
const coords = (v: Values) => (v.lat && v.lng ? { lat: Number(v.lat), lng: Number(v.lng) } : {});
const nameValues = (r: AdminRow): Values => ({ nameEn: r.nameEn, nameHi: r.nameHi });

/**
 * Country → state → city → area, each level opened by picking a row in the level above.
 * Workers choose their area from these lists, so a city needs at least one area to be usable.
 */
export function LocationsAdmin({ initialCountries }: { initialCountries: AdminCountry[] }) {
  const [countries, setCountries] = useState(initialCountries);
  const [country, setCountry] = useState<AdminCountry | null>(initialCountries.length === 1 ? initialCountries[0] : null);
  const [states, setStates] = useState<AdminState[]>([]);
  const [state, setState] = useState<AdminState | null>(null);
  const [cities, setCities] = useState<AdminCity[]>([]);
  const [city, setCity] = useState<AdminCity | null>(null);
  const [areas, setAreas] = useState<AdminArea[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async <T,>(level: string, path: string, set: (rows: T[]) => void) => {
    setLoading(level);
    setError(null);
    try {
      set(await api<T[]>(path));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load');
    } finally {
      setLoading(null);
    }
  };
  const reloadCountries = () => load<AdminCountry>('countries', '/admin/locations/countries', setCountries);
  const reloadStates = (countryId: number) => load<AdminState>('states', `/admin/locations/states?countryId=${countryId}`, setStates);
  const reloadCities = (stateId: number) => load<AdminCity>('cities', `/admin/locations/states/${stateId}/cities`, setCities);
  const reloadAreas = (cityId: number) => load<AdminArea>('areas', `/admin/locations/cities/${cityId}/areas`, setAreas);

  /** Every write: call the API, refresh that list, and clear the app's cached location lists. */
  const write = async (path: string, method: 'POST' | 'PATCH', body: unknown, reload: () => Promise<void>) => {
    await api(path, { method, body });
    await Promise.all([reload(), refreshPublicData('locations')]);
  };

  // first open with exactly one country: show its states straight away
  useEffect(() => {
    if (initialCountries.length === 1) void reloadStates(initialCountries[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickCountry = (c: AdminCountry) => {
    setCountry(c);
    setState(null);
    setCity(null);
    setCities([]);
    setAreas([]);
    void reloadStates(c.id);
  };
  const pickState = (s: AdminState) => {
    setState(s);
    setCity(null);
    setAreas([]);
    void reloadCities(s.id);
  };
  const pickCity = (c: AdminCity) => {
    setCity(c);
    void reloadAreas(c.id);
  };

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      {countries.length === 0 && <Alert tone="info">Start by adding a country (e.g. IN · India · भारत), then its states, cities and areas.</Alert>}

      <EntityList<AdminCountry>
        title="Countries"
        items={countries}
        meta={(c) => c.code}
        selectedId={country?.id}
        onSelect={pickCountry}
        createFields={[{ key: 'code', label: 'Code', placeholder: 'IN', required: true, maxLength: 3, upper: true, hint: '(ISO, 2–3 letters)' }, ...NAME_FIELDS]}
        editFields={NAME_FIELDS}
        toValues={nameValues}
        toPatch={namesPatch}
        onCreate={(v) => write('/admin/locations/countries', 'POST', { code: v.code.trim(), ...names(v) }, reloadCountries)}
        onUpdate={(id, patch) => write(`/admin/locations/countries/${id}`, 'PATCH', patch, reloadCountries)}
        addLabel="Add country"
        emptyText="No countries yet."
        loading={loading === 'countries'}
      />

      {country && (
        <EntityList<AdminState>
          title={`States in ${country.nameEn}`}
          items={states}
          meta={(s) => s.code}
          selectedId={state?.id}
          onSelect={pickState}
          createFields={[{ key: 'code', label: 'Code', placeholder: 'RJ', required: true, maxLength: 8, upper: true }, ...NAME_FIELDS]}
          editFields={NAME_FIELDS}
          toValues={nameValues}
          toPatch={namesPatch}
          onCreate={(v) => write('/admin/locations/states', 'POST', { countryId: country.id, code: v.code.trim(), ...names(v) }, () => reloadStates(country.id))}
          onUpdate={(id, patch) => write(`/admin/locations/states/${id}`, 'PATCH', patch, () => reloadStates(country.id))}
          addLabel="Add state"
          emptyText="No states yet."
          loading={loading === 'states'}
        />
      )}

      {state && (
        <EntityList<AdminCity>
          title={`Cities in ${state.nameEn}`}
          items={cities}
          selectedId={city?.id}
          onSelect={pickCity}
          createFields={NAME_FIELDS}
          editFields={NAME_FIELDS}
          toValues={nameValues}
          toPatch={namesPatch}
          onCreate={(v) => write('/admin/locations/cities', 'POST', { stateId: state.id, ...names(v) }, () => reloadCities(state.id))}
          onUpdate={(id, patch) => write(`/admin/locations/cities/${id}`, 'PATCH', patch, () => reloadCities(state.id))}
          addLabel="Add city"
          emptyText="No cities yet."
          loading={loading === 'cities'}
        />
      )}

      {city && (
        <EntityList<AdminArea>
          title={`Areas in ${city.nameEn}`}
          items={areas}
          meta={(a) => (a.location ? `${a.location.coordinates[1].toFixed(4)}, ${a.location.coordinates[0].toFixed(4)}` : 'no map point yet')}
          createFields={[...NAME_FIELDS.map((f) => ({ ...f, maxLength: 120 })), ...LAT_LNG]}
          editFields={[...NAME_FIELDS.map((f) => ({ ...f, maxLength: 120 })), ...LAT_LNG]}
          toValues={(a) => ({ ...nameValues(a), lat: a.location ? String(a.location.coordinates[1]) : '', lng: a.location ? String(a.location.coordinates[0]) : '' })}
          toPatch={(v) => ({ ...namesPatch(v), ...coords(v) })}
          onCreate={(v) => write('/admin/locations/areas', 'POST', { cityId: city.id, ...names(v), ...coords(v) }, () => reloadAreas(city.id))}
          onUpdate={(id, patch) => write(`/admin/locations/areas/${id}`, 'PATCH', patch, () => reloadAreas(city.id))}
          addLabel="Add area"
          emptyText="No areas yet — workers in this city need at least one."
          loading={loading === 'areas'}
        />
      )}
    </div>
  );
}
