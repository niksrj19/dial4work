'use server';

import { revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/features/catalog/api';
import { getSession } from '@/lib/api/server';

/**
 * After an admin adds or edits categories / locations, drop the cached public lists so the
 * home page, search and worker onboarding show the change straight away (not after the
 * 1–24 h cache window). The backend already checked the admin's role on the write itself.
 */
export async function refreshPublicData(tag: 'catalog' | 'locations') {
  const session = await getSession();
  if (!session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin')) return;
  revalidateTag(CACHE_TAGS[tag]);
}
