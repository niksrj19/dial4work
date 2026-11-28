import { redirect } from 'next/navigation';
import { AdminCountry, LocationsAdmin } from '@/features/admin/setup/LocationsAdmin';
import { getSession, serverApi } from '@/lib/api/server';

/** Countries → states → cities → areas. Ops admin / super admin only (the API checks too). */
export default async function AdminLocationsPage() {
  const session = await getSession();
  if (!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin')) redirect('/admin');
  const countries = await serverApi<AdminCountry[]>('/admin/locations/countries');
  return <LocationsAdmin initialCountries={countries} />;
}
