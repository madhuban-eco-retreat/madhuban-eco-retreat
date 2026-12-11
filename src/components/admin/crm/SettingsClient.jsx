'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, Toggle, Button } from '@/components/admin/ui';
import { CRM_ROLES, INTERESTS } from '@/lib/crm/core.mjs';
import { postJson } from './LeadActions';

const GROUPS = [
    { title: 'Lead sources', items: [
            ['website_leads_enabled', 'Website enquiry forms', 'Copy every website enquiry into the CRM (the Google Sheet keeps working too).'],
            ['abandoned_bookings_enabled', 'Left booking without paying', 'Bookings stuck at the payment page for 30 minutes become a lead.'],
            ['meta_leads_enabled', 'Meta lead forms', 'Needs the Meta app webhook and META_PAGE_ACCESS_TOKEN.', 'meta'],
            ['google_ads_enabled', 'Google Ads lead forms', 'Needs the webhook added in Google Ads and GOOGLE_ADS_WEBHOOK_KEY.', 'google'],
            ['call_log_enabled', 'Phone call log', 'Missed and incoming calls from the free phone app on the business phone.', 'calls'],
        ] },
    { title: 'WhatsApp', items: [
            ['whatsapp_enabled', 'WhatsApp inbox', 'Needs the business number connected to Meta’s WhatsApp Cloud API.', 'whatsapp'],
            ['auto_whatsapp_not_answering', 'Auto WhatsApp when a lead does not answer', 'Sends the template below after an unanswered call.', 'whatsapp'],
        ] },
    { title: 'Marketing', items: [
            ['journey_enabled', 'Guest messages', 'Booking confirmation, 2-day reminder, check-in welcome and review request.', 'whatsapp'],
            ['campaigns_enabled', 'Bulk WhatsApp campaigns', 'Lets Marketing send approved templates to saved lists.', 'whatsapp'],
        ] },
];

export function SettingsClient({ settings: initial, connections }) {
    const router = useRouter();
    const [s, setS] = useState(initial);
    const [busy, setBusy] = useState(false);
    async function save(patch) {
        setBusy(true);
        try {
            const next = await postJson('/api/admin/crm/settings', patch, 'PATCH');
            setS(next);
            toast.success('Saved');
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (<div className="space-y-5">
      {GROUPS.map((g) => (<Card key={g.title}>
          <h2 className="mb-4 font-display text-xl text-charcoal">{g.title}</h2>
          <div className="space-y-4">
            {g.items.map(([key, label, desc, needs]) => {
                const missing = needs && !connections[needs];
                return (<div key={key}>
                  <Toggle checked={!!s[key]} disabled={busy || (missing && !s[key])} onChange={(v) => save({ [key]: v })} label={label} description={desc}/>
                  {missing && <p className="ml-14 mt-1 font-body text-xs font-semibold text-[#9A3412]">Not connected yet. See the setup guide before switching on.</p>}
                </div>);
            })}
          </div>
        </Card>))}

      <Card>
        <h2 className="mb-4 font-display text-xl text-charcoal">How new leads are shared out</h2>
        <div className="space-y-2">
          {[['round_robin', 'In turn', 'Each new lead goes to the next salesperson who receives leads.'], ['by_interest', 'By type', 'Same, but only among people who handle that type (Resort, Day Outing, Hiking).'], ['none', 'Nobody', 'New leads stay unassigned; anyone can pick them up.']].map(([v, label, desc]) => (<label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl border border-admin-card-border p-3">
              <input type="radio" name="assign" checked={s.assignment_mode === v} onChange={() => save({ assignment_mode: v })} className="mt-1"/>
              <span><span className="font-body text-sm font-semibold">{label}</span><br /><span className="font-body text-xs text-charcoal/70">{desc}</span></span>
            </label>))}
        </div>
        <div className="mt-4">
          <Toggle checked={!!s.manager_can_export} disabled={busy} onChange={(v) => save({ manager_can_export: v })} label="Sales manager may download leads to Excel" description="Otherwise only the owner can."/>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-xl text-charcoal">Links and templates</h2>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            save(Object.fromEntries(['not_answering_template', 'maps_url', 'google_review_url', 'tripadvisor_review_url'].map((k) => [k, String(fd.get(k) ?? '').trim()])));
        }}>
          {[['not_answering_template', 'Template for “we tried calling”', 'missed_your_call'], ['maps_url', 'Google Maps location link', 'https://maps.app.goo.gl/…'], ['google_review_url', 'Google review link', 'https://g.page/r/…/review'], ['tripadvisor_review_url', 'TripAdvisor review link', 'https://www.tripadvisor.in/…']].map(([k, label, ph]) => (<label key={k} className="flex flex-col gap-1 font-body text-xs font-semibold uppercase tracking-wider text-charcoal">
              {label}
              <input name={k} defaultValue={s[k] ?? ''} placeholder={ph} className="h-10 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm font-normal normal-case tracking-normal"/>
            </label>))}
          <div className="md:col-span-2"><Button type="submit" loading={busy}>Save links</Button></div>
        </form>
      </Card>
    </div>);
}

export function TeamClient({ people, selfId }) {
    const router = useRouter();
    const [rows, setRows] = useState(people);
    const [savingId, setSavingId] = useState(null);
    const update = (id, patch) => setRows((rs) => rs.map((r) => (r.user_id === id ? { ...r, ...patch } : r)));
    async function save(r) {
        setSavingId(r.user_id);
        try {
            await postJson('/api/admin/crm/team', { user_id: r.user_id, display_name: r.display_name || r.email, crm_role: r.crm_role || (r.user_id === selfId ? 'owner' : null), receives_leads: r.receives_leads, lead_interests: r.lead_interests, is_active: true }, 'PUT');
            toast.success(`Saved ${r.display_name || r.email}`);
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setSavingId(null);
        }
    }
    return (<Card>
      <h2 className="font-display text-xl text-charcoal">Team and roles</h2>
      <p className="mt-1 font-body text-sm text-charcoal/70">
        Everyone with an admin login is listed. To add a new person, create their login first (as for the rest of the admin panel), then give them a CRM role here.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] font-body text-sm">
          <thead>
            <tr className="border-b border-admin-card-border text-left text-xs text-charcoal/70">
              <th className="py-2 pr-3 font-semibold">Login</th>
              <th className="py-2 pr-3 font-semibold">Name shown in CRM</th>
              <th className="py-2 pr-3 font-semibold">CRM role</th>
              <th className="py-2 pr-3 font-semibold">Gets new leads</th>
              <th className="py-2 pr-3 font-semibold">Handles</th>
              <th className="py-2 font-semibold"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-admin-card-border">
            {rows.map((r) => (<tr key={r.user_id}>
                <td className="py-3 pr-3"><div className="font-medium">{r.email}</div><div className="text-xs text-charcoal/60">Panel: {r.panel_role}{r.is_active ? '' : ' (inactive)'}</div></td>
                <td className="py-3 pr-3"><input value={r.display_name ?? ''} onChange={(e) => update(r.user_id, { display_name: e.target.value })} aria-label="Name shown in CRM" className="h-9 w-40 rounded-lg border border-admin-card-border bg-admin-card-bg px-2"/></td>
                <td className="py-3 pr-3">
                  <select value={r.crm_role ?? ''} disabled={r.user_id === selfId} onChange={(e) => update(r.user_id, { crm_role: e.target.value || null })} aria-label="CRM role" className="h-9 rounded-lg border border-admin-card-border bg-admin-card-bg px-2">
                    <option value="">Default ({r.default_role ? CRM_ROLES[r.default_role] : 'no CRM access'})</option>
                    {Object.entries(CRM_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="py-3 pr-3"><input type="checkbox" checked={!!r.receives_leads} onChange={(e) => update(r.user_id, { receives_leads: e.target.checked })} aria-label="Gets new leads" className="h-5 w-5"/></td>
                <td className="py-3 pr-3">
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(INTERESTS).filter(([k]) => k !== 'other').map(([k, v]) => {
                    const on = (r.lead_interests ?? []).includes(k);
                    return (<button key={k} type="button" aria-pressed={on} onClick={() => update(r.user_id, { lead_interests: on ? r.lead_interests.filter((x) => x !== k) : [...(r.lead_interests ?? []), k] })} className={`rounded-full border px-2 py-0.5 text-xs ${on ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border'}`}>{v}</button>);
                })}
                  </div>
                  <p className="mt-1 text-[11px] text-charcoal/50">None picked = all types</p>
                </td>
                <td className="py-3"><Button size="sm" loading={savingId === r.user_id} onClick={() => save(r)}>Save</Button></td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>);
}
