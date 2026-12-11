import Link from 'next/link';
import { redirect } from 'next/navigation';
import { nowMs } from '@/lib/crm/time';
import { getCrmContext } from '@/lib/crm/context';
import { memberNames } from '@/lib/crm/leads';
import { SOURCES } from '@/lib/crm/core.mjs';
import { Card } from '@/components/admin/ui';
import { PageHeader } from '@/components/admin/crm/bits';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Reports — Sales CRM' };
export const dynamic = 'force-dynamic';

async function fetchAll(build, max = 10000) {
    const out = [];
    for (let from = 0; from < max; from += 1000) {
        const { data } = await build().range(from, from + 999);
        out.push(...(data ?? []));
        if (!data || data.length < 1000)
            break;
    }
    return out;
}

function minutesLabel(m) {
    if (m === null || Number.isNaN(m))
        return '—';
    if (m < 60)
        return `${Math.round(m)} min`;
    if (m < 48 * 60)
        return `${(m / 60).toFixed(1)} hours`;
    return `${Math.round(m / 1440)} days`;
}

export default async function ReportsPage({ searchParams }) {
    const ctx = await getCrmContext();
    if (!ctx.can('view_reports'))
        redirect('/admin/crm');
    const sp = await searchParams;
    const days = [7, 30, 90].includes(Number(sp?.days)) ? Number(sp.days) : 30;
    const since = new Date(nowMs() - days * 86400000).toISOString();
    const db = ctx.db;

    const [leads, touches, names] = await Promise.all([
        fetchAll(() => db.from('crm_leads').select('id, source, stage, owner_id, created_at').gte('created_at', since).neq('source', 'import').order('created_at')),
        fetchAll(() => db.from('crm_activities').select('lead_id, kind, actor_id, occurred_at').in('kind', ['call_outcome', 'whatsapp_out']).not('actor_id', 'is', null).gte('occurred_at', since).order('occurred_at'), 20000),
        memberNames(db),
    ]);
    const firstTouch = new Map();
    for (const t of touches) {
        if (!firstTouch.has(t.lead_id))
            firstTouch.set(t.lead_id, t);
    }
    const responseMins = (ls) => {
        const v = ls.map((l) => firstTouch.get(l.id)).map((t, i) => (t ? (Date.parse(t.occurred_at) - Date.parse(ls[i].created_at)) / 60000 : null)).filter((x) => x !== null && x >= 0).sort((a, b) => a - b);
        return v.length ? v[Math.floor(v.length / 2)] : null;
    };
    const booked = leads.filter((l) => l.stage === 'booked').length;
    const untouched = leads.filter((l) => !firstTouch.has(l.id) && !['booked', 'lost'].includes(l.stage)).length;

    const bySource = Object.keys(SOURCES).map((k) => {
        const ls = leads.filter((l) => l.source === k);
        return { key: k, label: SOURCES[k], leads: ls.length, booked: ls.filter((l) => l.stage === 'booked').length, lost: ls.filter((l) => l.stage === 'lost').length };
    }).filter((r) => r.leads > 0).sort((a, b) => b.leads - a.leads);
    const maxLeads = Math.max(1, ...bySource.map((r) => r.leads));

    const people = [...new Set([...leads.map((l) => l.owner_id), ...touches.map((t) => t.actor_id)].filter(Boolean))].map((id) => {
        const ls = leads.filter((l) => l.owner_id === id);
        return {
            id, name: names.get(id) ?? 'Former staff', leads: ls.length,
            calls: touches.filter((t) => t.actor_id === id && t.kind === 'call_outcome').length,
            booked: ls.filter((l) => l.stage === 'booked').length,
            reply: responseMins(ls),
        };
    }).sort((a, b) => b.leads - a.leads);

    const tiles = [
        { n: leads.length, label: 'New leads' },
        { n: minutesLabel(responseMins(leads)), label: 'Typical time to first call or message' },
        { n: booked, label: 'Of these, booked' },
        { n: leads.length ? `${((booked / leads.length) * 100).toFixed(1)}%` : '—', label: 'Leads that booked' },
        { n: untouched, label: 'Open leads nobody has called yet', warn: untouched > 0 },
    ];

    return (<div className="space-y-5">
      <PageHeader title={`Reports · last ${days} days`} subtitle="Counts leads that came in during this period (imported leads are left out).">
        {[7, 30, 90].map((d) => (<Link key={d} href={`/admin/crm/reports?days=${d}`} className={cn('inline-flex h-9 items-center rounded-xl border px-3 font-body text-sm', d === days ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border bg-admin-card-bg')}>{d} days</Link>))}
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t) => (<Card key={t.label} variant="compact">
            <p className={cn('font-display text-3xl', t.warn ? 'text-[#B42318]' : 'text-charcoal')}>{t.n}</p>
            <p className="mt-1 font-body text-xs text-charcoal/70">{t.label}</p>
          </Card>))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-xl text-charcoal">Leads and bookings by source</h2>
          {bySource.length === 0 && <p className="font-body text-sm text-charcoal/60">No leads in this period.</p>}
          <ul className="space-y-3">
            {bySource.map((r) => (<li key={r.key} className="flex items-center gap-3 font-body text-sm">
                <span className="w-32 flex-shrink-0">{r.label}</span>
                <div className="h-3.5 flex-1 rounded-md bg-charcoal/10" aria-hidden="true"><div className="h-3.5 rounded-md bg-forest-green" style={{ width: `${(r.leads / maxLeads) * 100}%` }}/></div>
                <span className="w-44 flex-shrink-0 text-right text-charcoal/70">{r.leads} leads · <strong className="text-[#1F5130]">{r.booked}</strong> booked{r.leads ? ` (${Math.round((r.booked / r.leads) * 100)}%)` : ''}</span>
              </li>))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-xl text-charcoal">Team</h2>
          <div className="overflow-x-auto">
            <table className="w-full font-body text-sm">
              <thead><tr className="text-left text-xs text-charcoal/70"><th className="py-2 font-semibold">Salesperson</th><th className="py-2 font-semibold">Leads</th><th className="py-2 font-semibold">Calls logged</th><th className="py-2 font-semibold">First reply</th><th className="py-2 font-semibold">Booked</th></tr></thead>
              <tbody className="divide-y divide-admin-card-border">
                {people.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-charcoal/60">No activity yet.</td></tr>}
                {people.map((p) => (<tr key={p.id}><td className="py-2 font-semibold">{p.name}</td><td className="py-2">{p.leads}</td><td className="py-2">{p.calls}</td><td className={cn('py-2', p.reply !== null && p.reply > 30 ? 'font-semibold text-[#B42318]' : '')}>{minutesLabel(p.reply)}</td><td className="py-2">{p.booked}</td></tr>))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>);
}
