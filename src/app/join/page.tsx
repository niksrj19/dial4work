import { redirect } from 'next/navigation';

/** Referral share links: /join?ref=RAMESH7K2 → login, then the role screen with the code filled in. */
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const code = (ref ?? '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 32);
  redirect(`/login?next=${encodeURIComponent(`/onboarding/role${code ? `?ref=${code}` : ''}`)}`);
}
