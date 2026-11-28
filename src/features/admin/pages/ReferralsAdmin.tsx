'use client';

import { Badge, Card } from '@/components/ui';
import { CreateCodeForm } from '@/features/admin/AdminButtons';
import { LoadError, Pager, Refreshing, Skeleton } from '@/features/admin/ListParts';
import { useApi, useUrlState } from '@/lib/hooks/useApi';
import { useT } from '@/lib/i18n/client';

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

const LIMIT = 25;

/** Acquisition report and the campaign / agent codes (paged). Both load in the browser, side by side. */
export function ReferralsAdmin({ isOps }: { isOps: boolean }) {
  const { t } = useT();
  const url = useUrlState();
  const offset = Math.max(0, Number(url.get('offset')) || 0);
  const report = useApi<Report>('/admin/analytics/referrals');
  const codes = useApi<{ items: Code[]; total: number }>(`/admin/referral-codes?limit=${LIMIT}&offset=${offset}`);

  return (
    <div className="flex flex-col gap-5">
      {report.error ? <LoadError message={report.error} onRetry={report.reload} /> : !report.data ? <Skeleton rows={2} /> : (
        <>
          <Card>
            <h2 className="mb-3 font-semibold">By channel</h2>
            <table className="w-full text-sm">
              <thead className="text-left text-muted"><tr><th className="py-1">Channel</th><th>Signups</th><th>Listed workers</th></tr></thead>
              <tbody>
                {report.data.byChannel.map((c) => (
                  <tr key={c.channel} className="border-t border-line"><td className="py-2">{c.channel}</td><td>{c.signups}</td><td>{c.listedWorkers}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted">Workers without attribution: {report.data.workersWithoutAttribution}</p>
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Top referring workers</h2>
            {report.data.topReferrers.length === 0 ? <p className="text-sm text-muted">None yet.</p> : (
              <ul className="flex flex-col gap-1 text-sm">
                {report.data.topReferrers.map((r) => <li key={r.workerId}>{r.name} · <b>{r.code}</b> · {r.signups} / {r.listedWorkers}</li>)}
              </ul>
            )}
          </Card>
        </>
      )}

      <Card className="flex flex-col gap-3 overflow-x-auto">
        <h2 className="font-semibold">Campaign & agent codes</h2>
        {codes.error ? <LoadError message={codes.error} onRetry={codes.reload} /> : !codes.data ? <Skeleton rows={3} /> : (
          <>
            <Refreshing on={codes.loading} />
            <table className="w-full min-w-[480px] text-sm">
              <thead className="text-left text-muted"><tr><th className="py-1">Code</th><th>Type</th><th>Channel</th><th>Signups</th><th>Listed</th></tr></thead>
              <tbody>
                {codes.data.items.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className="py-2 font-semibold">{c.code} {!c.isActive && <Badge>off</Badge>}<div className="text-xs font-normal text-muted">{c.label}</div></td>
                    <td>{c.type}</td><td>{c.channel}</td><td>{c.signups}</td><td>{c.listedWorkers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {codes.data.items.length === 0 && <p className="text-sm text-muted">No codes yet.</p>}
            <Pager total={codes.data.total} limit={LIMIT} offset={offset} loading={codes.loading} onChange={(o) => url.set({ offset: o })} />
          </>
        )}
      </Card>

      {isOps && (
        <Card>
          <h2 className="mb-3 font-semibold">{t('admin.createCode')}</h2>
          <CreateCodeForm onDone={() => { codes.reload(); report.reload(); }} />
        </Card>
      )}
    </div>
  );
}
