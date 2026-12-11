'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, Button } from '@/components/admin/ui';
import { INTERESTS, SOURCES, STAGES } from '@/lib/crm/core.mjs';
import { postJson } from './LeadActions';

const sel = 'h-10 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm';

export function NewCampaign({ disabled }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [template, setTemplate] = useState('');
    const [interest, setInterest] = useState('');
    const [source, setSource] = useState('');
    const [stages, setStages] = useState(['new', 'contacted', 'interested', 'quote_sent', 'not_answering', 'lost']);
    const [days, setDays] = useState('90');
    const [when, setWhen] = useState('');
    const [count, setCount] = useState(null);
    const [busy, setBusy] = useState(false);
    const audience = { interest: interest || null, source: source || null, stages, created_within_days: days ? Number(days) : null };
    const audienceKey = JSON.stringify(audience);
    useEffect(() => {
        if (!open)
            return;
        const t = setTimeout(() => {
            postJson('/api/admin/crm/campaigns/audience', JSON.parse(audienceKey)).then(setCount).catch(() => setCount(null));
        }, 300);
        return () => clearTimeout(t);
    }, [audienceKey, open]);

    async function create(schedule) {
        if (!name.trim() || !template.trim())
            return toast.error('Give the campaign a name and the Meta template name');
        if (schedule && !when)
            return toast.error('Pick when to send');
        setBusy(true);
        try {
            await postJson('/api/admin/crm/campaigns', { name, template_name: template, template_language: 'en', audience, scheduled_at: schedule ? new Date(when).toISOString() : null });
            toast.success(schedule ? 'Campaign scheduled' : 'Saved as draft');
            setOpen(false);
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    if (!open)
        return <Button onClick={() => setOpen(true)} disabled={disabled}>+ New campaign</Button>;
    const toggleStage = (k) => setStages((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
    const cost = count ? Math.round(count.count * 0.8631) : 0;
    return (<Card className="w-full space-y-4">
      <h2 className="font-display text-xl text-charcoal">New campaign</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1 font-body text-xs font-semibold uppercase tracking-wider">Campaign name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Christmas & New Year offer" className="h-10 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm font-normal normal-case tracking-normal"/>
        </label>
        <label className="flex flex-col gap-1 font-body text-xs font-semibold uppercase tracking-wider">Meta template name (approved)
          <input value={template} onChange={(e) => setTemplate(e.target.value.trim())} placeholder="christmas_offer_2026" className="h-10 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-mono text-sm font-normal normal-case tracking-normal"/>
        </label>
      </div>
      <p className="font-body text-xs text-charcoal/60">The template&apos;s {'{{1}}'} is filled with each person&apos;s first name.</p>
      <div>
        <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wider">Who gets it</p>
        <div className="flex flex-wrap gap-2">
          <select value={interest} onChange={(e) => setInterest(e.target.value)} aria-label="Interest" className={sel}>
            <option value="">Any interest</option>
            {Object.entries(INTERESTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source" className={sel}>
            <option value="">Any source</option>
            {Object.entries(SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Enquired within" className={sel}>
            <option value="30">Enquired in the last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
            <option value="">Any time</option>
          </select>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {STAGES.map((s) => (<button key={s.key} type="button" aria-pressed={stages.includes(s.key)} onClick={() => toggleStage(s.key)} className={`rounded-full border px-3 py-1 font-body text-xs ${stages.includes(s.key) ? 'border-forest-green bg-forest-green text-ivory' : 'border-admin-card-border'}`}>{s.label}</button>))}
        </div>
      </div>
      <div className="rounded-xl bg-cream px-4 py-3 font-body text-sm">
        {count ? <>Reaches <strong>{count.count}</strong> people · about ₹{cost.toLocaleString('en-IN')} + GST · {count.optedOut} who asked to stop are left out automatically.</> : 'Counting…'}
        {count?.count > 250 && <p className="mt-1 text-xs text-[#7A4B00]">A new WhatsApp account can message 250 different people a day (2,000 after Meta Business Verification). Larger campaigns are sent over several days.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="Send at" className={sel}/>
        <Button onClick={() => create(true)} loading={busy}>Schedule</Button>
        <Button variant="secondary" onClick={() => create(false)} loading={busy}>Save as draft</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </Card>);
}

export function CampaignActions({ id, status }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [when, setWhen] = useState('');
    async function act(body) {
        setBusy(true);
        try {
            await postJson(`/api/admin/crm/campaigns/${id}`, body, 'PATCH');
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    if (status === 'draft' || status === 'cancelled') {
        return (<div className="flex gap-1">
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="Send at" className="h-8 rounded-lg border border-admin-card-border px-2 text-xs"/>
        <Button size="sm" disabled={!when} loading={busy} onClick={() => act({ action: 'schedule', scheduled_at: new Date(when).toISOString() })}>Schedule</Button>
      </div>);
    }
    if (status === 'scheduled' || status === 'sending')
        return <Button size="sm" variant="secondary" loading={busy} onClick={() => act({ action: 'cancel' })}>Cancel</Button>;
    return null;
}
