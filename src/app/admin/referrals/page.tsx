import { Badge, Card } from '@/components/ui';
import { CreateCodeForm } from '@/features/admin/AdminButtons';
import { getSession, serverApi } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';

interface Code {
  id: string;
  code: string;
  type: string;
  channel: string;
  label: string | null;
  isActive: boolean;
  signups: number;
  listedWorkers: number;
}
interface Report {
  byChannel: { channel: string; signups: number; listedWorkers: number }[];
  topReferrers: { workerId: string; name: string; code: string; signups: number; listedWorkers: number }[];
  workersWithoutAttribution: number;
}

export default async function AdminReferralsPage() {
  const [{ t }, session, codes, report] = await Promise.all([getT(), getSession(), serverApi<Code[]>('/admin/referral-codes'), serverApi<Report>('/admin/analytics/referrals')]);
  const isOps = session?.roles.some((r) => r === 'ops_admin' || r === 'super_admin');

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <h2 className="mb-3 font-semibold">By channel</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-muted"><tr><th className="py-1">Channel</th><th>Signups</th><th>Listed workers</th></tr></thead>
          <tbody>
            {report.byChannel.map((c) => (
              <tr key={c.channel} className="border-t border-line"><td className="py-2">{c.channel}</td><td>{c.signups}</td><td>{c.listedWorkers}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Workers without attribution: {report.workersWithoutAttribution}</p>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Top referring workers</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {report.topReferrers.map((r) => <li key={r.workerId}>{r.name} · <b>{r.code}</b> · {r.signups} / {r.listedWorkers}</li>)}
        </ul>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="mb-3 font-semibold">Campaign & agent codes</h2>
        <table className="w-full min-w-[480px] text-sm">
          <thead className="text-left text-muted"><tr><th className="py-1">Code</th><th>Type</th><th>Channel</th><th>Signups</th><th>Listed</th></tr></thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="py-2 font-semibold">{c.code} {!c.isActive && <Badge>off</Badge>}<div className="text-xs font-normal text-muted">{c.label}</div></td>
                <td>{c.type}</td><td>{c.channel}</td><td>{c.signups}</td><td>{c.listedWorkers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {isOps && (
        <Card>
          <h2 className="mb-3 font-semibold">{t('admin.createCode')}</h2>
          <CreateCodeForm />
        </Card>
      )}
    </div>
  );
}
