import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCrmContext } from '@/lib/crm/context';
import { crmNav, formatPhone, interestLabel } from '@/lib/crm/core.mjs';
import { memberNames } from '@/lib/crm/leads';
import { Card } from '@/components/admin/ui';
import { PageHeader, SourceChip, fmtWhen } from '@/components/admin/crm/bits';
import { CallAndLog, WhatsAppButton } from '@/components/admin/crm/LeadActions';
import { AddLeadButton } from '@/components/admin/crm/AddLeadButton';

export const metadata = { title: 'Today — Sales CRM' };
export const dynamic = 'force-dynamic';

const LEAD_COLS = 'id, name, phone, source, interest, stage, owner_id, next_follow_up_at, created_at, call_attempts';

function endOfIstDay() {
    const IST = 330 * 60000;
    const ist = new Date(Date.now() + IST);
    return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1) - IST).toISOString();
}

export default async function TodayPage() {
    const ctx = await getCrmContext();
    if (!ctx.can('view_today'))
        redirect(crmNav(ctx.role)[0]?.href ?? '/admin');
    const db = ctx.db;
    const now = new Date().toISOString();
    const mine = (q) => (ctx.can('view_all_leads') ? q : q.or(`owner_id.eq.${ctx.user.id},owner_id.is.null`));
    const open = (q) => q.not('stage', 'in', '(booked,lost)');

    const [missedRes, newRes, overdueRes, laterRes, names] = await Promise.all([
        db.from('crm_calls').select(`id, phone, occurred_at, lead_id, crm_leads ( ${LEAD_COLS} )`).eq('direction', 'missed').is('handled_at', null).order('occurred_at', { ascending: false }).limit(100),
        mine(db.from('crm_leads').select(LEAD_COLS).eq('stage', 'new').lte('next_follow_up_at', now)).order('created_at', { ascending: true }).limit(100),
        mine(open(db.from('crm_leads').select(LEAD_COLS).neq('stage', 'new').lte('next_follow_up_at', now))).order('next_follow_up_at', { ascending: true }).limit(100),
        mine(open(db.from('crm_leads').select(LEAD_COLS).gt('next_follow_up_at', now).lte('next_follow_up_at', endOfIstDay()))).order('next_follow_up_at', { ascending: true }).limit(100),
        memberNames(db),
    ]);

    // One row per number, newest missed call first, only leads this user may see.
    const seen = new Set();
    const missed = [];
    for (const c of missedRes.data ?? []) {
        const lead = Array.isArray(c.crm_leads) ? c.crm_leads[0] : c.crm_leads;
        if (seen.has(c.phone))
            continue;
        seen.add(c.phone);
        if (lead && !ctx.can('view_all_leads') && lead.owner_id && lead.owner_id !== ctx.user.id)
            continue;
        const count = (missedRes.data ?? []).filter((x) => x.phone === c.phone).length;
        missed.push({ lead: lead ?? { id: null, name: 'Unknown caller', phone: c.phone, source: 'call', interest: 'other' }, why: count > 1 ? `Called ${count} times` : 'Called the business number', when: fmtWhen(c.occurred_at), late: true });
    }
    const missedPhones = new Set(missed.map((m) => m.lead.phone));
    const toRow = (l, late) => ({ lead: l, why: `${interestLabel(l.interest)}${l.owner_id ? ` · ${names.get(l.owner_id) ?? ''}` : ' · Not assigned'}${l.call_attempts ? ` · ${l.call_attempts} unanswered` : ''}`, when: fmtWhen(l.next_follow_up_at), late });
    const groups = [
        { key: 'missed', title: 'Missed calls to return', hint: 'They called you. Call back first.', tone: 'bg-[#FBE3DC]', dot: 'bg-[#C7552F]', rows: missed },
        { key: 'new', title: 'New leads', hint: 'Call within 15 minutes.', tone: 'bg-[#E6EEFB]', dot: 'bg-[#1D4E9E]', rows: (newRes.data ?? []).filter((l) => !missedPhones.has(l.phone)).map((l) => ({ ...toRow(l, false), when: `Came ${fmtWhen(l.created_at)}` })) },
        { key: 'overdue', title: 'Follow-ups due now', hint: 'Promised a call. Red means late.', tone: 'bg-[#FFF4DC]', dot: 'bg-[#B7791F]', rows: (overdueRes.data ?? []).filter((l) => !missedPhones.has(l.phone)).map((l) => toRow(l, true)) },
        { key: 'later', title: 'Later today', hint: '', tone: 'bg-[#EEF2EA]', dot: 'bg-forest-green', rows: (laterRes.data ?? []).map((l) => toRow(l, false)) },
    ];
    const total = groups.reduce((s, g) => s + g.rows.length, 0);
    const hello = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false });
    const greet = Number(hello) < 12 ? 'Good morning' : Number(hello) < 17 ? 'Good afternoon' : 'Good evening';

    return (<div>
      <PageHeader title={`${greet}, ${ctx.name}`} subtitle="Work down this list from the top. Red means late.">
        <AddLeadButton />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {groups.map((g) => (<Card key={g.key} variant="compact">
            <p className="font-display text-3xl text-charcoal">{g.rows.length}</p>
            <p className="mt-1 font-body text-xs text-charcoal/70">{g.title}</p>
          </Card>))}
      </div>

      {total === 0 && (<Card className="text-center">
          <p className="font-display text-xl text-charcoal">All done for now</p>
          <p className="mt-1 font-body text-sm text-charcoal/70">No missed calls, new leads or follow-ups waiting. New ones appear here as they come in.</p>
        </Card>)}

      <div className="space-y-5">
        {groups.filter((g) => g.rows.length).map((g) => (<section key={g.key} className="overflow-hidden rounded-xl border border-admin-card-border bg-admin-card-bg">
            <div className={`flex items-center gap-3 px-5 py-3 ${g.tone}`}>
              <span className={`h-2.5 w-2.5 rounded-full ${g.dot}`} aria-hidden="true"/>
              <h2 className="font-body text-sm font-semibold text-charcoal">{g.title}</h2>
              <span className="font-body text-xs text-charcoal/70">{g.hint}</span>
            </div>
            <ul className="divide-y divide-admin-card-border">
              {g.rows.map((r, i) => (<li key={`${r.lead.id ?? r.lead.phone}-${i}`} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-[220px] flex-1">
                    {r.lead.id ? (<Link href={`/admin/crm/leads/${r.lead.id}`} className="font-body text-[15px] font-semibold text-charcoal hover:underline underline-offset-4">{r.lead.name}</Link>) : (<span className="font-body text-[15px] font-semibold text-charcoal">{r.lead.name}</span>)}
                    <SourceChip source={r.lead.source} className="ml-2"/>
                    <p className="mt-0.5 font-body text-xs text-charcoal/70">{formatPhone(r.lead.phone)} · {r.why}</p>
                  </div>
                  <span className={`min-w-[120px] font-body text-sm font-semibold ${r.late ? 'text-[#B42318]' : 'text-charcoal'}`}>{r.when}</span>
                  {r.lead.id && (<div className="flex gap-2">
                      <CallAndLog lead={{ id: r.lead.id, name: r.lead.name, phone: r.lead.phone, phoneDisplay: formatPhone(r.lead.phone) }} autoWhatsApp={ctx.settings.auto_whatsapp_not_answering && ctx.settings.whatsapp_enabled}/>
                      <WhatsAppButton lead={r.lead} inboxEnabled={ctx.settings.whatsapp_enabled}/>
                    </div>)}
                </li>))}
            </ul>
          </section>))}
      </div>
    </div>);
}
