import { PRIVACY } from '@/features/legal/content';
import { LegalPage } from '@/features/legal/LegalPage';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return <LegalPage doc={PRIVACY} />;
}
