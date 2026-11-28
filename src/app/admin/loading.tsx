import { Skeleton } from '@/features/admin/ListParts';

/** Shown the instant an admin tab is clicked, while the server prepares the page. */
export default function AdminLoading() {
  return <Skeleton rows={5} />;
}
