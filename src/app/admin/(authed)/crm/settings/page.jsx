import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getCrmContext } from '@/lib/crm/context';
import { resolveCrmRole } from '@/lib/crm/core.mjs';
import { Card } from '@/components/admin/ui';
import { PageHeader } from '@/components/admin/crm/bits';
import { SettingsClient, TeamClient } from '@/components/admin/crm/SettingsClient';

export const metadata = { title: 'CRM settings — Sales CRM' };
export const dynamic = 'force-dynamic';

const has = (...keys) => keys.every((k) => Boolean(process.env[k]));

export default async function CrmSettingsPage() {
    const ctx = await getCrmContext();
    if (!ctx.can('manage_settings'))
        redirect('/admin/crm');
    const [{ data: profiles }, { data: members }] = await Promise.all([
        ctx.db.from('user_profiles').select('user_id, email, full_name, role, is_active').order('email'),
        ctx.db.from('crm_members').select('*'),
    ]);
    const memberById = new Map((members ?? []).map((m) => [m.user_id, m]));
    const people = (profiles ?? []).map((p) => {
        const m = memberById.get(p.user_id);
        return {
            user_id: p.user_id, email: p.email ?? p.full_name ?? p.user_id, panel_role: p.role, is_active: p.is_active,
            display_name: m?.display_name ?? p.full_name ?? (p.email ?? '').split('@')[0],
            crm_role: m?.crm_role ?? null, receives_leads: m?.receives_leads ?? false, lead_interests: m?.lead_interests ?? [],
            default_role: resolveCrmRole({ panelRole: p.role, member: null }),
        };
    });
    const connections = {
        meta: has('META_APP_SECRET', 'META_VERIFY_TOKEN', 'META_PAGE_ACCESS_TOKEN'),
        whatsapp: has('META_APP_SECRET', 'META_VERIFY_TOKEN', 'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'),
        calls: has('CRM_CALL_LOG_KEY'),
        google: has('GOOGLE_ADS_WEBHOOK_KEY'),
        cron: has('CRON_SECRET'),
    };
    const h = await headers();
    const origin = `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('host') ?? 'your-site'}`;
    const rows = [
        ['Meta app webhook (lead forms + WhatsApp)', `${origin}/api/crm/webhooks/meta`, connections.meta || connections.whatsapp],
        ['Phone app (missed / incoming calls)', `${origin}/api/crm/webhooks/call-log`, connections.calls],
        ['Google Ads lead form webhook', `${origin}/api/crm/webhooks/google-ads`, connections.google],
        ['Background jobs, every 15 minutes', `${origin}/api/cron/crm`, connections.cron],
    ];
    return (<div className="space-y-5">
      <PageHeader title="CRM settings" subtitle="Everything that talks to Meta, Google or WhatsApp starts switched off. Turn each part on once it is connected."/>
      <Card>
        <h2 className="mb-3 font-display text-xl text-charcoal">Connections</h2>
        <ul className="divide-y divide-admin-card-border">
          {rows.map(([label, url, ok]) => (<li key={url} className="flex flex-wrap items-center gap-3 py-3">
              <span className={`rounded-full px-2.5 py-0.5 font-body text-xs font-semibold ${ok ? 'bg-admin-status-confirmed-bg text-admin-status-confirmed-fg' : 'bg-admin-status-neutral-bg text-admin-status-neutral-fg'}`}>{ok ? 'Keys set' : 'Not set up'}</span>
              <span className="font-body text-sm font-medium text-charcoal">{label}</span>
              <code className="ml-auto break-all rounded bg-charcoal/5 px-2 py-1 font-mono text-xs">{url}</code>
            </li>))}
        </ul>
        <p className="mt-3 font-body text-xs text-charcoal/60">Step-by-step setup is in docs/crm-setup.md in the website repository.</p>
      </Card>
      <TeamClient people={people} selfId={ctx.user.id}/>
      <SettingsClient settings={ctx.settings} connections={connections}/>
    </div>);
}
