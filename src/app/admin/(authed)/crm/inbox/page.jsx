import Link from 'next/link';
import { redirect } from 'next/navigation';
import { nowMs } from '@/lib/crm/time';
import { getCrmContext, canSeeLead } from '@/lib/crm/context';
import { formatPhone } from '@/lib/crm/core.mjs';
import { PageHeader, OffNotice, fmtWhen } from '@/components/admin/crm/bits';
import { InboxComposer, AutoRefresh } from '@/components/admin/crm/InboxComposer';
import { cn } from '@/lib/utils';

export const metadata = { title: 'WhatsApp inbox — Sales CRM' };
export const dynamic = 'force-dynamic';

export default async function InboxPage({ searchParams }) {
    const ctx = await getCrmContext();
    if (!ctx.can('view_inbox'))
        redirect('/admin/crm/leads');
    const sp = await searchParams;
    const db = ctx.db;

    // Latest messages, grouped into one conversation per phone number.
    const { data: recent } = await db.from('crm_wa_messages').select('phone, lead_id, direction, body, occurred_at, read_by_staff_at').order('occurred_at', { ascending: false }).limit(600);
    const convMap = new Map();
    for (const m of recent ?? []) {
        if (!convMap.has(m.phone))
            convMap.set(m.phone, { phone: m.phone, leadId: m.lead_id, last: m, unread: 0 });
        const c = convMap.get(m.phone);
        if (m.direction === 'in' && !m.read_by_staff_at)
            c.unread++;
        if (!c.leadId && m.lead_id)
            c.leadId = m.lead_id;
    }
    const leadIds = [...new Set([...convMap.values()].map((c) => c.leadId).filter(Boolean))];
    if (typeof sp?.lead === 'string' && /^[0-9a-f-]{36}$/.test(sp.lead))
        leadIds.push(sp.lead);
    const { data: leads } = leadIds.length ? await db.from('crm_leads').select('id, name, phone, owner_id').in('id', leadIds) : { data: [] };
    const leadById = new Map((leads ?? []).map((l) => [l.id, l]));
    const conversations = [...convMap.values()]
        .map((c) => ({ ...c, lead: leadById.get(c.leadId) }))
        .filter((c) => !c.lead || canSeeLead(ctx, c.lead));

    let current = typeof sp?.lead === 'string' ? leadById.get(sp.lead) : null;
    if (current && !canSeeLead(ctx, current))
        current = null;
    if (!current && conversations[0]?.lead)
        current = conversations[0].lead;

    let thread = [];
    let windowOpen = false;
    if (current?.phone) {
        const { data } = await db.from('crm_wa_messages').select('id, direction, body, occurred_at, status, origin, error').eq('phone', current.phone).order('occurred_at', { ascending: false }).limit(200);
        thread = (data ?? []).reverse();
        const lastIn = [...thread].reverse().find((m) => m.direction === 'in');
        windowOpen = Boolean(lastIn && nowMs() - Date.parse(lastIn.occurred_at) < 24 * 3600000);
        await db.from('crm_wa_messages').update({ read_by_staff_at: new Date().toISOString() }).eq('phone', current.phone).eq('direction', 'in').is('read_by_staff_at', null);
    }
    const { data: steps } = await db.from('crm_journey_steps').select('template_name');
    const templates = [...new Set([ctx.settings.not_answering_template, ...(steps ?? []).map((s) => s.template_name)].filter(Boolean))];

    return (<div>
      <PageHeader title="WhatsApp inbox" subtitle="Chats on the official business number. Every message is also saved on the guest's lead page."/>
      {!ctx.settings.whatsapp_enabled && (<OffNotice canChange={ctx.can('manage_settings')}>
          WhatsApp is not switched on yet. Once the business number is connected to Meta&apos;s WhatsApp API, chats appear here.
        </OffNotice>)}
      {ctx.settings.whatsapp_enabled && <AutoRefresh seconds={20}/>}
      <div className="flex min-h-[560px] flex-wrap overflow-hidden rounded-xl border border-admin-card-border bg-admin-card-bg">
        <ul className="max-h-[70vh] min-w-[240px] flex-1 overflow-y-auto border-r border-admin-card-border">
          {conversations.length === 0 && <li className="p-6 font-body text-sm text-charcoal/60">No chats yet.</li>}
          {conversations.map((c) => (<li key={c.phone}>
              <Link href={c.lead ? `/admin/crm/inbox?lead=${c.lead.id}` : '#'} className={cn('block border-b border-admin-card-border px-4 py-3', current?.phone === c.phone ? 'bg-forest-green/10' : 'hover:bg-cream/60')}>
                <div className="flex justify-between gap-2">
                  <span className="font-body text-sm font-semibold text-charcoal">{c.lead?.name && c.lead.name !== 'Unknown' ? c.lead.name : formatPhone(c.phone)}</span>
                  <span className="whitespace-nowrap font-body text-[11px] text-charcoal/60">{fmtWhen(c.last.occurred_at)}</span>
                </div>
                <p className="mt-0.5 truncate font-body text-xs text-charcoal/70">{c.last.direction === 'out' ? 'You: ' : ''}{c.last.body}</p>
                {c.unread > 0 && <span className="mt-1 inline-block rounded-full bg-[#1F7A3D] px-2 py-0.5 font-body text-[11px] font-semibold text-white">{c.unread} new</span>}
              </Link>
            </li>))}
        </ul>
        <div className="flex min-w-[340px] flex-[3] flex-col">
          {current ? (<>
              <div className="flex items-center gap-3 border-b border-admin-card-border px-4 py-3">
                <div className="flex-1">
                  <p className="font-body text-sm font-semibold text-charcoal">{current.name}</p>
                  <p className="font-body text-xs text-charcoal/60">{formatPhone(current.phone)}</p>
                </div>
                <Link href={`/admin/crm/leads/${current.id}`} className="h-9 rounded-xl border border-admin-card-border px-3 py-2 font-body text-xs">Open lead</Link>
              </div>
              <div className="flex max-h-[55vh] flex-1 flex-col gap-2 overflow-y-auto bg-[#F4F0E6] p-4">
                {thread.length === 0 && <p className="m-auto font-body text-sm text-charcoal/60">No messages with this guest yet.</p>}
                {thread.map((m) => (<div key={m.id} className={cn('max-w-[75%] rounded-2xl px-3 py-2 font-body text-sm', m.direction === 'out' ? 'self-end bg-[#DDF0E0]' : 'self-start bg-white')}>
                    <p className="whitespace-pre-line break-words">{m.body}</p>
                    <p className="mt-1 text-[11px] text-charcoal/60">{fmtWhen(m.occurred_at)}{m.direction === 'out' ? ` · ${m.status}${m.origin !== 'inbox' ? ` · ${m.origin.replace(/_/g, ' ')}` : ''}` : ''}</p>
                    {m.error && <p className="text-[11px] text-[#B42318]">{m.error}</p>}
                  </div>))}
              </div>
              {ctx.can('send_whatsapp') && <InboxComposer leadId={current.id} windowOpen={windowOpen} templates={templates} disabled={!ctx.settings.whatsapp_enabled}/>}
            </>) : (<p className="m-auto p-6 font-body text-sm text-charcoal/60">Pick a chat on the left.</p>)}
        </div>
      </div>
    </div>);
}
