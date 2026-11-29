import { getCities, getStates, getTopSkills } from '@/features/catalog/api';
import { HomeCity } from '@/features/location/HomeCity';
import { getSavedLocation } from '@/features/location/server';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';
import { Tiles } from './Tiles';

/** "📍 Ajmer, Rajasthan · Change", or the one-time "Where do you need work done?" picker. Streams in. */
export async function CitySection() {
  const [{ lang }, session, loc, states] = await Promise.all([getT(), getSession(), getSavedLocation(), getStates()]);
  if (states.length === 0) return null;
  const cities = loc ? await getCities(loc.stateId) : [];
  const city = loc ? cities.find((c) => c.id === loc.cityId) : undefined;
  const state = loc ? states.find((s) => s.id === loc.stateId) : undefined;
  const label = city ? [pick(lang, city), state && pick(lang, state)].filter(Boolean).join(', ') : null;
  return <HomeCity states={states} current={loc && city ? loc : null} label={label} loggedIn={!!session} />;
}

/** The 10 most wanted kinds of work in the person's city (cached a day per city). Streams in. */
export async function TopSection() {
  const [{ t, lang }, loc] = await Promise.all([getT(), getSavedLocation()]);
  // Top list and the city's name are fetched side by side.
  const [top, cities] = await Promise.all([getTopSkills(loc?.cityId), loc ? getCities(loc.stateId) : Promise.resolve([])]);
  const city = loc ? cities.find((c) => c.id === loc.cityId) : undefined;
  const where = loc ? `&stateId=${loc.stateId}&cityId=${loc.cityId}` : '';
  return (
    <>
      <h2 id="top-services" className="mb-3 text-base font-semibold">
        {city ? t('home.topIn', { city: pick(lang, city) }) : t('home.chooseService')}
      </h2>
      <Tiles list={top.map((s) => ({ id: s.skillId, nameEn: s.nameEn, nameHi: s.nameHi }))} lang={lang} where={where} />
    </>
  );
}
