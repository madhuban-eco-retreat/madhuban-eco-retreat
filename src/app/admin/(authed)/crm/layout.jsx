import { getCrmContext } from '@/lib/crm/context';
import { crmNav } from '@/lib/crm/core.mjs';
import { CrmSubNav } from '@/components/admin/crm/CrmSubNav';

export const metadata = { title: 'Sales CRM — Madhuban Admin' };

export default async function CrmLayout({ children }) {
    const ctx = await getCrmContext();
    if (!ctx?.role) {
        return (<div className="mx-auto max-w-lg rounded-2xl border border-admin-card-border bg-admin-card-bg p-8">
        <h1 className="font-display text-2xl font-medium text-charcoal">No CRM access</h1>
        <p className="mt-3 font-body text-sm text-charcoal/70">
          Your login can use the admin panel but has no CRM role yet. Ask the owner to add you in CRM settings › Team.
        </p>
      </div>);
    }
    if (ctx.settings._missing) {
        return (<div className="mx-auto max-w-2xl rounded-2xl border border-admin-card-border bg-admin-card-bg p-8">
        <h1 className="font-display text-2xl font-medium text-charcoal">The CRM is installed but its database tables are not created yet</h1>
        <p className="mt-3 font-body text-sm text-charcoal/70">
          Run <code className="rounded bg-charcoal/5 px-1">supabase/migrations/20261211_crm.sql</code> once in the Supabase SQL editor, then reload this page. Setup steps are in <code className="rounded bg-charcoal/5 px-1">docs/crm-setup.md</code>.
        </p>
      </div>);
    }
    const nowIso = new Date().toISOString();
    const own = ctx.can('view_all_leads') ? null : ctx.user.id;
    let overdueQ = ctx.db.from('crm_leads').select('id', { count: 'exact', head: true }).lte('next_follow_up_at', nowIso).not('stage', 'in', '(booked,lost)');
    if (own)
        overdueQ = overdueQ.or(`owner_id.eq.${own},owner_id.is.null`);
    const [{ count: due }, { count: missed }, { count: unread }] = await Promise.all([
        overdueQ,
        ctx.db.from('crm_calls').select('id', { count: 'exact', head: true }).eq('direction', 'missed').is('handled_at', null),
        ctx.settings.whatsapp_enabled
            ? ctx.db.from('crm_wa_messages').select('id', { count: 'exact', head: true }).eq('direction', 'in').is('read_by_staff_at', null)
            : Promise.resolve({ count: 0 }),
    ]);
    return (<div>
      <CrmSubNav items={crmNav(ctx.role).map(({ key, label, href }) => ({ key, label, href }))} badges={{ today: (due ?? 0) + (missed ?? 0), calls: missed ?? 0, inbox: unread ?? 0 }}/>
      {children}
    </div>);
}
