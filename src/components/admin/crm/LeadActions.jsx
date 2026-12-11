'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Phone, MessageCircle } from 'lucide-react';
import { Modal } from '@/components/admin/ui';
import { cn } from '@/lib/utils';

const OUTCOMES = [
    { value: 'answered', label: 'Answered' },
    { value: 'not_answered', label: 'Not answered' },
    { value: 'busy', label: 'Busy / cut the call' },
    { value: 'wrong_number', label: 'Wrong number' },
];
const NEXTS = [
    { value: 'in_2_hours', label: 'In 2 hours' },
    { value: 'tomorrow_11', label: 'Tomorrow 11 AM' },
    { value: 'in_3_days', label: 'In 3 days' },
    { value: 'next_week', label: 'Next week' },
    { value: 'custom', label: 'Pick date & time' },
    { value: 'none', label: 'No follow-up' },
];

export async function postJson(url, body, method = 'POST') {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok)
        throw new Error(json.error || 'Something went wrong');
    return json;
}

function Choice({ active, onClick, children }) {
    return (<button type="button" onClick={onClick} aria-pressed={active} className={cn('min-h-11 rounded-xl border px-3 py-2 text-left font-body text-sm transition-colors', active ? 'border-forest-green bg-forest-green/10 font-semibold text-forest-green ring-1 ring-forest-green' : 'border-admin-card-border bg-admin-card-bg text-charcoal hover:bg-charcoal/5')}>
      {children}
    </button>);
}

/**
 * "Call" opens the phone dialer and the "what happened?" form together, so
 * logging the result is one tap after hanging up.
 */
export function CallAndLog({ lead, autoWhatsApp = false, size = 'md', label = 'Call' }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [outcome, setOutcome] = useState('');
    const [next, setNext] = useState('');
    const [custom, setCustom] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);
    const reset = () => { setOutcome(''); setNext(''); setCustom(''); setNote(''); };
    async function save() {
        if (!outcome)
            return toast.error('Tap what happened on the call');
        if (!next && outcome !== 'wrong_number')
            return toast.error('Pick the next follow-up');
        let follow = outcome === 'wrong_number' ? 'none' : next;
        if (next === 'custom') {
            if (!custom)
                return toast.error('Pick the follow-up date and time');
            follow = new Date(custom).toISOString();
        }
        setSaving(true);
        try {
            const res = await postJson(`/api/admin/crm/leads/${lead.id}/activity`, { type: 'call', outcome, follow_up: follow, note: note || undefined });
            toast.success(res.whatsapp === 'sent' ? 'Saved. WhatsApp sent to the guest.' : 'Saved');
            if (res.whatsapp?.startsWith('failed'))
                toast.error(`Auto WhatsApp ${res.whatsapp}`);
            setOpen(false);
            reset();
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setSaving(false);
        }
    }
    const big = size === 'lg';
    return (<>
      <a href={lead.phone ? `tel:+${lead.phone}` : undefined} onClick={() => setOpen(true)} className={cn('inline-flex items-center justify-center gap-2 rounded-xl bg-forest-green font-body font-medium text-ivory transition-colors hover:bg-forest-green/90', big ? 'h-12 px-5 text-base' : 'h-10 px-4 text-sm')}>
        <Phone className="h-4 w-4" aria-hidden="true"/> {label}
      </a>
      <Modal open={open} onClose={() => setOpen(false)} title={`Call ${lead.name}`} size="lg">
        <div className="space-y-5">
          <p className="font-body text-sm text-charcoal/70">
            Calling <a href={`tel:+${lead.phone}`} className="font-semibold text-forest-green underline-offset-4 hover:underline">{lead.phoneDisplay}</a>. When the call ends, tap what happened.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {OUTCOMES.map((o) => (<Choice key={o.value} active={outcome === o.value} onClick={() => setOutcome(o.value)}>{o.label}</Choice>))}
          </div>
          {(outcome === 'not_answered' || outcome === 'busy') && autoWhatsApp && (<p className="rounded-xl bg-admin-status-confirmed-bg px-4 py-3 font-body text-sm text-admin-status-confirmed-fg">
              An automatic WhatsApp will go to the guest: “We tried calling about your Madhuban enquiry.”
            </p>)}
          {outcome !== 'wrong_number' && (<div>
              <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wider text-charcoal">Next follow-up</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {NEXTS.map((o) => (<Choice key={o.value} active={next === o.value} onClick={() => setNext(o.value)}>{o.label}</Choice>))}
              </div>
              {next === 'custom' && (<input type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Follow-up date and time" className="mt-3 h-10 w-full rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm"/>)}
              {next === 'none' && (<p className="mt-2 font-body text-xs text-charcoal/60">Only for leads that are Booked or Lost. Open leads always need a next step.</p>)}
            </div>)}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note (optional): e.g. wants 2 rooms on 14 Dec, call after 6 PM" aria-label="Call note" className="w-full rounded-xl border border-admin-card-border bg-admin-card-bg px-3 py-2 font-body text-sm"/>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-xl border border-admin-card-border px-4 font-body text-sm">Cancel</button>
            <button type="button" onClick={save} disabled={saving} className="h-10 rounded-xl bg-forest-green px-5 font-body text-sm font-medium text-ivory disabled:opacity-50">
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>
    </>);
}

/**
 * Opens the chat in the CRM inbox once WhatsApp is connected; until then,
 * opens WhatsApp itself (wa.me) so staff can still message in one tap.
 */
export function WhatsAppButton({ lead, inboxEnabled, size = 'md' }) {
    const big = size === 'lg';
    const cls = cn('inline-flex items-center justify-center gap-2 rounded-xl border border-[#BFDCC2] bg-[#E3F1E4] font-body font-medium text-[#1F5130] transition-colors hover:bg-[#d4ead6]', big ? 'h-12 px-5 text-base' : 'h-10 px-4 text-sm');
    if (!lead.phone)
        return null;
    if (inboxEnabled) {
        return (<Link href={`/admin/crm/inbox?lead=${lead.id}`} className={cls}>
        <MessageCircle className="h-4 w-4" aria-hidden="true"/> WhatsApp
      </Link>);
    }
    return (<a href={`https://wa.me/${lead.phone}`} target="_blank" rel="noopener noreferrer" className={cls}>
      <MessageCircle className="h-4 w-4" aria-hidden="true"/> WhatsApp
    </a>);
}
