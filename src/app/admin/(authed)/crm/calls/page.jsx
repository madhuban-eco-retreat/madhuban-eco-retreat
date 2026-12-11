import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCrmContext } from '@/lib/crm/context';
import { formatPhone } from '@/lib/crm/core.mjs';
import { memberNames } from '@/lib/crm/leads';
import { PageHeader, OffNotice, fmtWhen } from '@/components/admin/crm/bits';
import { CallAndLog } from '@/components/admin/crm/LeadActions';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Calls — Sales CRM' };
export const dynamic = 'force-dynamic';

const TYPE = {
    missed: ['Missed', 'bg-[#FBE3DC] text-[#9A3412]'],
    incoming: ['Incoming', 'bg-[#DDF0E0] text-[#1F5130]'],
    outgoing: ['Outgoing', 'bg-[#E6EEFB] text-[#1D4E9E]'],
};

export default async function CallsPage({ searchParams }) {
    const ctx = await getCrmContext();
    if (!ctx.can('view_calls'))
        redirect('/admin/crm/leads');
    const sp = await searchParams;
    const filter = ['missed', 'incoming', 'open'].includes(sp?.show) ? sp.show : '';
    let q = ctx.db.from('crm_calls').select('id, phone, direction, occurred_at, handled_at, handled_by, lead_id, crm_leads ( id, name, owner_id, stage )').order('occurred_at', { ascending: false }).limit(200);
    if (filter === 'missed')
        q = q.eq('direction', 'missed');
    if (filter === 'incoming')
        q = q.eq('direction', 'incoming');
    if (filter === 'open')
        q = q.eq('direction', 'missed').is('handled_at', null);
    const [{ data }, names] = await Promise.all([q, memberNames(ctx.db)]);
    const calls = (data ?? []).map((c) => ({ ...c, lead: Array.isArray(c.crm_leads) ? c.crm_leads[0] : c.crm_leads }))
        .filter((c) => ctx.can('view_all_leads') || !c.lead?.owner_id || c.lead.owner_id === ctx.user.id);
    const tabs = [['', 'All'], ['open', 'Missed, not called back'], ['missed', 'All missed'], ['incoming', 'Incoming']];

    return (<div>
      <PageHeader title="Calls" subtitle="Every missed and incoming call on the business number, logged automatically. No recordings."/>
      {!ctx.settings.call_log_enabled && (<OffNotice canChange={ctx.can('manage_settings')}>
          Call logging is switched off. Once the phone app on the business phone is set up, switch on “Phone call log”.
        </OffNotice>)}
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (<Link key={k} href={k ? `/admin/crm/calls?show=${k}` : '/admin/crm/calls'} className={cn('inline-flex h-9 items-center rounded-xl border px-3 font-body text-sm', filter === k ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border bg-admin-card-bg text-charcoal hover:bg-charcoal/5')}>{label}</Link>))}
      </div>
      <div className="overflow-hidden rounded-xl border border-admin-card-border bg-admin-card-bg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] font-body text-sm">
            <thead>
              <tr className="border-b border-admin-card-border bg-cream text-left text-xs text-charcoal/70">
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Caller</th>
                <th className="px-4 py-3 font-semibold">Lead</th>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-card-border">
              {calls.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-charcoal/60">No calls yet.</td></tr>}
              {calls.map((c) => {
            const [label, cls] = TYPE[c.direction];
            return (<tr key={c.id}>
                    <td className="px-4 py-3"><span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', cls)}>{label}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatPhone(c.phone)}</td>
                    <td className="px-4 py-3">{c.lead ? <Link href={`/admin/crm/leads/${c.lead.id}`} className="font-semibold hover:underline underline-offset-4">{c.lead.name}</Link> : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-charcoal/70">{fmtWhen(c.occurred_at)}</td>
                    <td className="px-4 py-3">
                      {c.direction === 'missed' && !c.handled_at && c.lead && ctx.can('edit_leads') && (<CallAndLog lead={{ id: c.lead.id, name: c.lead.name, phone: c.phone, phoneDisplay: formatPhone(c.phone) }} label="Call back" autoWhatsApp={ctx.settings.auto_whatsapp_not_answering && ctx.settings.whatsapp_enabled}/>)}
                      {c.direction === 'missed' && c.handled_at && (<span className="text-xs font-semibold text-[#1F5130]">Called back{c.handled_by && names.get(c.handled_by) ? ` by ${names.get(c.handled_by)}` : ''} · {fmtWhen(c.handled_at)}</span>)}
                    </td>
                  </tr>);
        })}
            </tbody>
          </table>
        </div>
      </div>
    </div>);
}
