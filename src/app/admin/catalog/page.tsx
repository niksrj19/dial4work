import { redirect } from 'next/navigation';
import { AdminCategory, CatalogAdmin } from '@/features/admin/setup/CatalogAdmin';
import { getSession, serverApi } from '@/lib/api/server';

/** Categories, skills and search words. Ops admin / super admin only (the API checks too). */
export default async function AdminCatalogPage() {
  const session = await getSession();
  if (!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin')) redirect('/admin');
  const categories = await serverApi<AdminCategory[]>('/admin/categories');
  return <CatalogAdmin initial={categories} />;
}
