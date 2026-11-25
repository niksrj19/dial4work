import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { CACHE_TAGS } from '@/features/catalog/api';

/**
 * Clears cached public data right away instead of waiting for the revalidate window.
 * Use after seeding, or after an admin changes categories / locations / the agreement:
 *
 *   curl -X POST http://localhost:3001/api/revalidate -H "x-revalidate-secret: $REVALIDATE_SECRET"
 *   curl -X POST "http://localhost:3001/api/revalidate?tag=catalog" -H "x-revalidate-secret: ..."
 *
 * Disabled unless REVALIDATE_SECRET is set.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = req.headers.get('x-revalidate-secret') ?? '';
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  }
  const all = Object.values(CACHE_TAGS) as string[];
  const tag = req.nextUrl.searchParams.get('tag');
  if (tag && !all.includes(tag)) return NextResponse.json({ message: `tag must be one of ${all.join(', ')}` }, { status: 400 });
  for (const t of tag ? [tag] : all) revalidateTag(t);
  return NextResponse.json({ revalidated: tag ? [tag] : all });
}
