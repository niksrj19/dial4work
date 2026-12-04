import { UsersAdmin } from '@/features/admin/pages/UsersAdmin';
import { getSession } from '@/lib/api/server';

/** The list loads in the browser, a page at a time; the server only reads who you are (no API call). */
export default async function AdminUsersPage() {
  const session = await getSession();
  const canSuspend = !!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin');
  const canDelete = !!session?.roles.includes('super_admin');
  const canManageAdmins = canDelete; // super admin only (the API checks this too)
  return <UsersAdmin canSuspend={canSuspend} canDelete={canDelete} canManageAdmins={canManageAdmins} myId={session?.userId ?? ''} />;
}
