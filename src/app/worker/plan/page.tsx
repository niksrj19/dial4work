import { redirect } from 'next/navigation';

/** Old address (still used in emails already sent): My plan now lives at /plan. */
export default function OldWorkerPlanPage() {
  redirect('/plan');
}
