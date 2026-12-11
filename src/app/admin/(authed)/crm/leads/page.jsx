import Link from 'next/link';
import { Download } from 'lucide-react';
import { nowMs } from '@/lib/crm/time';
import { getCrmContext } from '@/lib/crm/context';
import { readLeadFilters, applyLeadFilters } from '@/lib/crm/queries';
import { memberNames } from '@/lib/crm/leads';
import { STAGES, SOURCES, INTERESTS, formatPhone, maskPhone, interestLabel } from '@/lib/crm/core.mjs';
import { PageHeader, SourceChip, StageBadge, fmtWhen } from '@/components/admin/crm/bits';
import { AddLeadButton } from '@/components/admin/crm/AddLeadButton';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Leads — Sales CRM' };
export const dynamic = 'force-dynamic';
const PER_PAGE = 50;

function qs(filters, patch) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...patch })) {
        if (v && !(k === 'page' && v === 1))
            p.set(k, String(v));
    }
    const s = p.toString();
    return s ? `?${s}` : '';
}

export default async function LeadsPage({ searchParams }) {
    const ctx = await getCrmContext();
    const f = readLeadFilters(await searchParams);
    const from = (f.page - 1) * PER_PAGE;
    const [{ data, count }, names, stageCounts] = await Promise.all([
        applyLeadFilters(ctx.db.from('crm_leads').select('id, name, phone, source, source_detail, interest, stage, owner_id, next_follow_up_at, created_at', { count: 'exact' }), f, ctx)
            .order('created_at', { ascending: false }).range(from, from + PER_PAGE - 1),
        memberNames(ctx.db),
        Promise.all(STAGES.map(async (s) => {
            const { count: c } = await applyLeadFilters(ctx.db.from('crm_leads').select('id', { count: 'exact', head: true }), { ...f, stage: s.key }, ctx);
            return [s.key, c ?? 0];
        })),
    ]);
    const leads = data ?? [];
    const counts = Object.fromEntries(stageCounts);
    const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
    const fullPhone = ctx.can('see_full_phone');
    const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));
    const now = nowMs();
    const owners = [...names.entries()];
    const selectCls = 'h-10 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm text-charcoal';

    return (<div>
      <PageHeader title={ctx.can('view_all_leads') ? 'All leads' : 'My leads'} subtitle={ctx.can('view_all_leads') ? (fullPhone ? 'Every enquiry from every source, in one list. Tap a name to open it.' : 'Read-only view. Phone numbers are partly hidden.') : 'Leads assigned to you, plus new ones nobody has picked up yet.'}>
        {ctx.can('export_leads') && (<a href={`/api/admin/crm/leads/export${qs(f, { page: 1 })}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-warm-beige px-4 font-body text-sm font-medium text-charcoal hover:bg-warm-beige/40">
            <Download className="h-4 w-4" aria-hidden="true"/> Download Excel
          </a>)}
        {ctx.can('edit_leads') && <AddLeadButton />}
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/admin/crm/leads${qs(f, { stage: '', page: 1 })}`} className={cn('inline-flex h-9 items-center rounded-xl border px-3 font-body text-sm', !f.stage ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border bg-admin-card-bg text-charcoal hover:bg-charcoal/5')}>All · {allCount}</Link>
        {STAGES.map((s) => (<Link key={s.key} href={`/admin/crm/leads${qs(f, { stage: s.key, page: 1 })}`} className={cn('inline-flex h-9 items-center rounded-xl border px-3 font-body text-sm', f.stage === s.key ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border bg-admin-card-bg text-charcoal hover:bg-charcoal/5')}>
            {s.label} · {counts[s.key] ?? 0}
          </Link>))}
      </div>

      <form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        {f.stage && <input type="hidden" name="stage" value={f.stage}/>}
        <input name="q" defaultValue={f.q} placeholder="Search name or phone" aria-label="Search name or phone" className="h-10 min-w-[220px] flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm"/>
        <select name="source" defaultValue={f.source} aria-label="Source" className={selectCls}>
          <option value="">Any source</option>
          {Object.entries(SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="interest" defaultValue={f.interest} aria-label="Interest" className={selectCls}>
          <option value="">Any interest</option>
          {Object.entries(INTERESTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {ctx.can('view_all_leads') && (<select name="owner" defaultValue={f.owner} aria-label="Owner" className={selectCls}>
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="none">Not assigned</option>
            {owners.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
          </select>)}
        <select name="days" defaultValue={f.days || ''} aria-label="Date" className={selectCls}>
          <option value="">Any time</option>
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
        <button type="submit" className="h-10 rounded-xl bg-forest-green px-4 font-body text-sm font-medium text-ivory">Apply</button>
        {(f.q || f.source || f.interest || f.owner || f.days) && <Link href={`/admin/crm/leads${qs({ stage: f.stage }, {})}`} className="font-body text-sm text-charcoal/70 underline underline-offset-4">Clear</Link>}
      </form>

      <div className="overflow-hidden rounded-xl border border-admin-card-border bg-admin-card-bg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] font-body text-sm">
            <thead>
              <tr className="border-b border-admin-card-border bg-cream text-left text-xs text-charcoal/70">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 font-semibold">Owner</th>
                <th className="px-4 py-3 font-semibold">Next step</th>
                <th className="px-4 py-3 font-semibold">Came in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-card-border">
              {leads.length === 0 && (<tr><td colSpan={7} className="px-4 py-10 text-center text-charcoal/60">No leads match. {f.q || f.stage ? 'Try clearing the filters.' : 'Leads appear here as they come in, or import your existing ones.'}</td></tr>)}
              {leads.map((l) => {
            const late = l.next_follow_up_at && Date.parse(l.next_follow_up_at) < now && !['booked', 'lost'].includes(l.stage);
            return (<tr key={l.id} className="hover:bg-cream/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/crm/leads/${l.id}`} className="font-semibold text-charcoal hover:underline underline-offset-4">{l.name}</Link>
                      <div className="text-xs text-charcoal/60">{interestLabel(l.interest)}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{fullPhone ? formatPhone(l.phone) : maskPhone(l.phone)}</td>
                    <td className="px-4 py-3"><SourceChip source={l.source}/><div className="mt-0.5 max-w-[180px] truncate text-xs text-charcoal/60" title={l.source_detail ?? ''}>{l.source_detail}</div></td>
                    <td className="px-4 py-3"><StageBadge stage={l.stage}/></td>
                    <td className="px-4 py-3">{names.get(l.owner_id) ?? <span className="text-charcoal/50">Not assigned</span>}</td>
                    <td className={cn('px-4 py-3 whitespace-nowrap', late ? 'font-semibold text-[#B42318]' : 'text-charcoal')}>{l.next_follow_up_at ? fmtWhen(l.next_follow_up_at) : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-charcoal/70">{fmtWhen(l.created_at)}</td>
                  </tr>);
        })}
            </tbody>
          </table>
        </div>
      </div>

      {pages > 1 && (<div className="mt-4 flex items-center justify-between font-body text-sm text-charcoal/70">
          <span>Page {f.page} of {pages} · {count} leads</span>
          <div className="flex gap-2">
            {f.page > 1 && <Link href={`/admin/crm/leads${qs(f, { page: f.page - 1 })}`} className="rounded-xl border border-admin-card-border px-3 py-2">Previous</Link>}
            {f.page < pages && <Link href={`/admin/crm/leads${qs(f, { page: f.page + 1 })}`} className="rounded-xl border border-admin-card-border px-3 py-2">Next</Link>}
          </div>
        </div>)}
    </div>);
}
