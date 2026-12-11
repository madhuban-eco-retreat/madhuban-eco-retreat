import Link from 'next/link';
import { notFound } from 'next/navigation';
import { nowMs } from '@/lib/crm/time';
import { getCrmContext, canSeeLead } from '@/lib/crm/context';
import { formatPhone, maskPhone, interestLabel } from '@/lib/crm/core.mjs';
import { Card } from '@/components/admin/ui';
import { SourceChip, StageBadge, fmtWhen } from '@/components/admin/crm/bits';
import { CallAndLog, WhatsAppButton } from '@/components/admin/crm/LeadActions';
import { StagePicker, OwnerPicker, FollowUpPicker, NoteForm, EditDetails } from '@/components/admin/crm/LeadControls';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Lead — Sales CRM' };
export const dynamic = 'force-dynamic';

const KIND = {
    form: ['Form', 'bg-[#E6EEFB] text-[#1D4E9E]'],
    note: ['Note', 'bg-[#F1ECE0] text-[#5B4A22]'],
    call_missed: ['Missed call', 'bg-[#FBE3DC] text-[#9A3412]'],
    call_incoming: ['Call', 'bg-[#EDE7F6] text-[#4C2E8A]'],
    call_outcome: ['Call', 'bg-[#EDE7F6] text-[#4C2E8A]'],
    whatsapp_in: ['WhatsApp in', 'bg-[#E3F1E4] text-[#1F5130]'],
    whatsapp_out: ['WhatsApp out', 'bg-[#E3F1E4] text-[#1F5130]'],
    booking: ['Booking', 'bg-[#FDEBD8] text-[#8A4A0B]'],
    stage: ['Stage', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'],
    assign: ['Owner', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'],
    follow_up: ['Follow-up', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'],
    system: ['System', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'],
    import: ['Imported', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'],
};

export default async function LeadPage({ params }) {
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/.test(id))
        notFound();
    const ctx = await getCrmContext();
    const { data: lead } = await ctx.db.from('crm_leads').select('*').eq('id', id).maybeSingle();
    if (!lead || !canSeeLead(ctx, lead))
        notFound();
    const [{ data: activities }, { data: members }, booking] = await Promise.all([
        ctx.db.from('crm_activities').select('*').eq('lead_id', id).order('occurred_at', { ascending: false }).limit(300),
        ctx.db.from('crm_members').select('user_id, display_name, crm_role, is_active').eq('is_active', true).order('display_name'),
        lead.booking_id ? ctx.db.from('bookings').select('id, booking_ref, status').eq('id', lead.booking_id).maybeSingle().then((r) => r.data) : Promise.resolve(null),
    ]);
    const owner = (members ?? []).find((m) => m.user_id === lead.owner_id);
    const fullPhone = ctx.can('see_full_phone');
    const canEdit = ctx.can('edit_leads');
    const open = !['booked', 'lost'].includes(lead.stage);
    const late = open && lead.next_follow_up_at && Date.parse(lead.next_follow_up_at) < nowMs();
    const clientLead = { id: lead.id, name: lead.name, phone: lead.phone, phoneDisplay: formatPhone(lead.phone) };
    const canSeeChats = ctx.can('view_inbox');

    return (<div className="space-y-5">
      <Link href="/admin/crm/leads" className="font-body text-sm text-forest-green underline-offset-4 hover:underline">← All leads</Link>

      <Card className="flex flex-wrap items-center gap-5">
        <div className="min-w-[260px] flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-medium text-charcoal">{lead.name}</h1>
            <StageBadge stage={lead.stage}/>
          </div>
          <p className="mt-1 font-body text-[15px] text-charcoal/80">
            {fullPhone ? formatPhone(lead.phone) : maskPhone(lead.phone)} · {interestLabel(lead.interest)}{lead.city ? ` · ${lead.city}` : ''}{lead.email && fullPhone ? ` · ${lead.email}` : ''}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 font-body text-xs text-charcoal/70">
            <SourceChip source={lead.source}/>
            {lead.source_detail && <span>{lead.source_detail}</span>}
            <span>· Came {fmtWhen(lead.created_at)}</span>
            {lead.marketing_opt_out && <span className="rounded-full bg-[#FBE3DC] px-2 py-0.5 font-semibold text-[#9A3412]">Opted out of marketing</span>}
            {booking && <Link href={`/admin/bookings/${booking.id}`} className="font-semibold text-forest-green underline underline-offset-4">Booking {booking.booking_ref}</Link>}
            {canEdit && <EditDetails lead={lead}/>}
          </div>
        </div>
        {canEdit && lead.phone && (<div className="flex flex-wrap gap-2">
            <CallAndLog lead={clientLead} size="lg" label="Call & log result" autoWhatsApp={ctx.settings.auto_whatsapp_not_answering && ctx.settings.whatsapp_enabled}/>
            <WhatsAppButton lead={lead} inboxEnabled={ctx.settings.whatsapp_enabled && canSeeChats} size="lg"/>
          </div>)}
      </Card>

      <Card variant="compact">
        <p className="mb-3 font-body text-xs font-semibold uppercase tracking-wider text-charcoal/70">Stage {canEdit && '(tap to change)'}</p>
        <StagePicker leadId={lead.id} stage={lead.stage} disabled={!canEdit}/>
        {lead.stage === 'lost' && lead.lost_reason && <p className="mt-2 font-body text-sm text-charcoal/70">Lost because: {lead.lost_reason}</p>}
      </Card>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="min-w-[320px] flex-[2]">
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-charcoal/70">Everything about this guest, newest first</p>
          {canEdit && <div className="mt-4"><NoteForm leadId={lead.id}/></div>}
          <ul className="mt-2 divide-y divide-admin-card-border">
            {(activities ?? []).filter((a) => canSeeChats || !a.kind.startsWith('whatsapp')).map((a) => {
            const [label, cls] = KIND[a.kind] ?? ['Update', 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'];
            return (<li key={a.id} className="flex gap-4 py-3">
                  <span className={cn('h-fit min-w-[96px] rounded-full px-2.5 py-0.5 text-center font-body text-xs font-semibold', cls)}>{label}</span>
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-line break-words font-body text-sm text-charcoal">{a.body}</p>
                    <p className="mt-0.5 font-body text-xs text-charcoal/60">{fmtWhen(a.occurred_at)}{a.actor_name ? ` · ${a.actor_name}` : ''}</p>
                  </div>
                </li>);
        })}
            {!activities?.length && <li className="py-6 text-center font-body text-sm text-charcoal/60">Nothing yet.</li>}
          </ul>
        </Card>

        <div className="flex min-w-[260px] flex-1 flex-col gap-5">
          <Card variant="compact" className={cn(late && 'border-[#F3C3B8] bg-[#FDECEA]')}>
            <p className="font-body text-xs font-semibold uppercase tracking-wider text-charcoal/70">Next follow-up</p>
            <p className={cn('mt-1 font-display text-2xl', late ? 'text-[#B42318]' : 'text-charcoal')}>
              {lead.next_follow_up_at ? fmtWhen(lead.next_follow_up_at) : open ? 'Not set' : '—'}
            </p>
            {open && <p className="font-body text-xs text-charcoal/60">Every open lead needs a next step.</p>}
            {canEdit && open && <FollowUpPicker leadId={lead.id}/>}
          </Card>

          <Card variant="compact">
            <div className="flex items-center justify-between gap-2">
              <p className="font-body text-xs font-semibold uppercase tracking-wider text-charcoal/70">Owner</p>
              <OwnerPicker leadId={lead.id} ownerId={lead.owner_id} members={members ?? []} canReassign={ctx.can('reassign_leads')} selfId={ctx.user.id}/>
            </div>
            <p className="mt-1 font-body text-sm text-charcoal">{owner?.display_name ?? 'Not assigned'}</p>
            {lead.call_attempts > 0 && <p className="mt-1 font-body text-xs text-charcoal/60">{lead.call_attempts} unanswered call{lead.call_attempts > 1 ? 's' : ''} in a row</p>}
          </Card>

          <Card variant="compact">
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wider text-charcoal/70">Form answers</p>
            {(lead.form_answers ?? []).length === 0 && <p className="font-body text-sm text-charcoal/60">None</p>}
            <dl className="space-y-2">
              {(lead.form_answers ?? []).map((a, i) => (<div key={i}>
                  <dt className="font-body text-xs text-charcoal/60">{a.q}</dt>
                  <dd className="font-body text-sm font-medium text-charcoal">{a.a}</dd>
                </div>))}
            </dl>
            {Object.keys(lead.utm ?? {}).length > 0 && (<p className="mt-3 font-body text-xs text-charcoal/60">Tracking: {Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(' · ')}</p>)}
          </Card>
        </div>
      </div>
    </div>);
}
