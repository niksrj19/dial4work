import Link from 'next/link';

/** Small links to the legal pages (sign-in page, account page, legal pages). Labels come from the caller's t(). */
export function LegalLinks({ labels }: { labels: { privacy: string; terms: string; deleteAccount: string } }) {
  const cls = 'underline hover:text-ink';
  return (
    <nav className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
      <Link href="/privacy" className={cls}>{labels.privacy}</Link>
      <Link href="/terms" className={cls}>{labels.terms}</Link>
      <Link href="/delete-account" className={cls}>{labels.deleteAccount}</Link>
    </nav>
  );
}
