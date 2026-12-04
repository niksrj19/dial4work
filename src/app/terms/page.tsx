import { TERMS } from '@/features/legal/content';
import { LegalPage } from '@/features/legal/LegalPage';

export const metadata = { title: 'Terms of Use' };

export default function TermsPage() {
  return <LegalPage doc={TERMS} />;
}
