import { redirect } from 'next/navigation';
import { getCrmContext } from '@/lib/crm/context';
import { PageHeader, OffNotice, fmtWhen } from '@/components/admin/crm/bits';
import { NewCampaign, CampaignActions } from '@/components/admin/crm/CampaignsClient';

export const metadata = { title: 'Campaigns — Sales CRM' };
export const dynamic = 'force-dynamic';

const STATUS = { draft: 'Draft', scheduled: 'Scheduled', sending: 'Sending', done: 'Sent', cancelled: 'Cancelled' };

export default async function CampaignsPage() {
    const ctx = await getCrmContext();
    if (!ctx.can('view_campaigns'))
        redirect('/admin/crm');
    const { data: campaigns } = await ctx.db.from('crm_campaigns').select('*').order('created_at', { ascending: false }).limit(50);
    // Per-campaign counts, one query per status bucket.
    const stats = new Map();
    await Promise.all((campaigns ?? []).map(async (c) => {
        const count = async (statuses) => {
            const { count: n } = await ctx.db.from('crm_campaign_recipients').select('lead_id', { count: 'exact', head: true }).eq('campaign_id', c.id).in('status', statuses);
            return n ?? 0;
        };
        const [sent, read, replied, failed] = await Promise.all([
            count(['sent', 'delivered', 'read', 'replied']), count(['read', 'replied']), count(['replied']), count(['failed']),
        ]);
        const { data: rec } = await ctx.db.from('crm_campaign_recipients').select('lead_id').eq('campaign_id', c.id).in('status', ['sent', 'delivered', 'read', 'replied']).limit(5000);
        let booked = 0;
        if (rec?.length) {
            const { count: b } = await ctx.db.from('crm_leads').select('id', { count: 'exact', head: true }).in('id', rec.map((r) => r.lead_id).slice(0, 1000)).eq('stage', 'booked').gte('updated_at', c.scheduled_at ?? c.created_at);
            booked = b ?? 0;
        }
        stats.set(c.id, { sent, read, replied, failed, booked });
    }));
    const s = ctx.settings;
    const canManage = ctx.can('manage_campaigns');

    return (<div>
      <PageHeader title="WhatsApp campaigns" subtitle="Send an approved message to a group of contacts, then see who read, replied and booked.">
        {canManage && <NewCampaign disabled={false}/>}
      </PageHeader>
      {(!s.campaigns_enabled || !s.whatsapp_enabled) && (<OffNotice canChange={ctx.can('manage_settings')}>
          Campaigns are built but switched off. You can prepare drafts now; nothing is sent until WhatsApp and Campaigns are switched on in CRM settings.
        </OffNotice>)}
      <div className="overflow-hidden rounded-xl border border-admin-card-border bg-admin-card-bg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] font-body text-sm">
            <thead>
              <tr className="border-b border-admin-card-border bg-cream text-left text-xs text-charcoal/70">
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Sent</th>
                <th className="px-4 py-3 font-semibold">Read</th>
                <th className="px-4 py-3 font-semibold">Replied</th>
                <th className="px-4 py-3 font-semibold">Booked</th>
                <th className="px-4 py-3 font-semibold">Cost (approx.)</th>
                <th className="px-4 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-card-border">
              {(campaigns ?? []).length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-charcoal/60">No campaigns yet.</td></tr>}
              {(campaigns ?? []).map((c) => {
            const st = stats.get(c.id) ?? {};
            return (<tr key={c.id}>
                    <td className="px-4 py-3"><div className="font-semibold">{c.name}</div><div className="text-xs text-charcoal/60">{c.template_name}{c.scheduled_at ? ` · ${fmtWhen(c.scheduled_at)}` : ''}</div></td>
                    <td className="px-4 py-3">{STATUS[c.status]}{st.failed ? <div className="text-xs text-[#B42318]">{st.failed} failed</div> : null}</td>
                    <td className="px-4 py-3">{st.sent}</td>
                    <td className="px-4 py-3">{st.read}</td>
                    <td className="px-4 py-3">{st.replied}</td>
                    <td className="px-4 py-3 font-semibold text-[#1F5130]">{st.booked}</td>
                    <td className="px-4 py-3">₹{Math.round((st.sent ?? 0) * 0.8631).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">{canManage && <CampaignActions id={c.id} status={c.status}/>}</td>
                  </tr>);
        })}
            </tbody>
          </table>
        </div>
      </div>
    </div>);
}
