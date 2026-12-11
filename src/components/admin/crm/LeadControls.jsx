'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Modal, Input, Select, Button } from '@/components/admin/ui';
import { STAGES, LOST_REASONS, INTERESTS, followUpAt } from '@/lib/crm/core.mjs';
import { cn } from '@/lib/utils';
import { postJson } from './LeadActions';

function useSave(leadId) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    async function save(patch, okMsg = 'Saved') {
        setBusy(true);
        try {
            await postJson(`/api/admin/crm/leads/${leadId}`, patch, 'PATCH');
            toast.success(okMsg);
            router.refresh();
            return true;
        }
        catch (e) {
            toast.error(e.message);
            return false;
        }
        finally {
            setBusy(false);
        }
    }
    return { save, busy };
}

export function StagePicker({ leadId, stage, disabled }) {
    const { save, busy } = useSave(leadId);
    const [lostOpen, setLostOpen] = useState(false);
    const [reason, setReason] = useState(LOST_REASONS[0]);
    return (<>
      <div className="flex flex-wrap gap-2">
        {STAGES.map((s) => (<button key={s.key} type="button" disabled={disabled || busy} aria-pressed={stage === s.key} onClick={() => (s.key === 'lost' ? setLostOpen(true) : s.key !== stage && save({ stage: s.key }, `Stage: ${s.label}`))} className={cn('h-10 rounded-xl border px-3 font-body text-sm transition-colors disabled:cursor-not-allowed', stage === s.key ? 'border-forest-green bg-forest-green font-semibold text-ivory' : 'border-admin-card-border bg-admin-card-bg text-charcoal hover:bg-charcoal/5 disabled:opacity-60')}>
            {s.label}
          </button>))}
      </div>
      <Modal open={lostOpen} onClose={() => setLostOpen(false)} title="Why was this lead lost?" size="sm">
        <div className="space-y-2">
          {LOST_REASONS.map((r) => (<label key={r} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-admin-card-border px-3 font-body text-sm">
              <input type="radio" name="lost" checked={reason === r} onChange={() => setReason(r)}/> {r}
            </label>))}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setLostOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={busy} onClick={async () => { if (await save({ stage: 'lost', lost_reason: reason }, 'Marked as Lost'))
        setLostOpen(false); }}>Mark Lost</Button>
          </div>
        </div>
      </Modal>
    </>);
}

export function OwnerPicker({ leadId, ownerId, members, canReassign, selfId }) {
    const { save, busy } = useSave(leadId);
    if (!canReassign) {
        if (ownerId)
            return null;
        return (<Button size="sm" variant="secondary" loading={busy} onClick={() => save({ owner_id: selfId }, 'This lead is now yours')}>Take this lead</Button>);
    }
    return (<select value={ownerId ?? ''} disabled={busy} onChange={(e) => save({ owner_id: e.target.value || null }, 'Owner changed')} aria-label="Owner" className="h-9 rounded-xl border border-admin-card-border bg-admin-card-bg px-2 font-body text-sm">
      <option value="">Not assigned</option>
      {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
    </select>);
}

export function FollowUpPicker({ leadId, disabled }) {
    const { save, busy } = useSave(leadId);
    const [custom, setCustom] = useState('');
    const set = (iso) => save({ next_follow_up_at: iso }, 'Follow-up set');
    return (<div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        {[['in_2_hours', 'In 2 hours'], ['tomorrow_11', 'Tomorrow 11 AM'], ['in_3_days', 'In 3 days'], ['next_week', 'Next week']].map(([k, label]) => (<button key={k} type="button" disabled={disabled || busy} onClick={() => set(followUpAt(k))} className="h-9 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-xs hover:bg-charcoal/5 disabled:opacity-50">{label}</button>))}
      </div>
      <div className="flex gap-2">
        <input type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} disabled={disabled} aria-label="Pick follow-up date and time" className="h-9 flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-2 font-body text-xs"/>
        <Button size="sm" variant="secondary" disabled={!custom || disabled} loading={busy} onClick={() => set(new Date(custom).toISOString())}>Set</Button>
      </div>
    </div>);
}

export function NoteForm({ leadId }) {
    const router = useRouter();
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    async function add(e) {
        e.preventDefault();
        if (!text.trim())
            return;
        setBusy(true);
        try {
            await postJson(`/api/admin/crm/leads/${leadId}/activity`, { type: 'note', body: text });
            setText('');
            router.refresh();
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (<form onSubmit={add} className="flex gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a note (e.g. wants 2 rooms, 14–15 Dec, budget ₹8,000)" aria-label="Note" className="h-10 flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm"/>
      <Button type="submit" variant="secondary" loading={busy}>Add note</Button>
    </form>);
}

export function EditDetails({ lead }) {
    const { save, busy } = useSave(lead.id);
    const [open, setOpen] = useState(false);
    const [f, setF] = useState({ name: lead.name, email: lead.email ?? '', city: lead.city ?? '', interest: lead.interest });
    const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
    return (<>
      <button type="button" onClick={() => setOpen(true)} className="font-body text-xs text-forest-green underline underline-offset-4">Edit details</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Edit details">
        <div className="space-y-4">
          <Input label="Name" value={f.name} onChange={set('name')}/>
          <Input label="Email" type="email" value={f.email} onChange={set('email')}/>
          <Input label="City" value={f.city} onChange={set('city')}/>
          <Select label="Interested in" value={f.interest} onChange={set('interest')} options={Object.entries(INTERESTS).map(([value, label]) => ({ value, label }))}/>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button loading={busy} onClick={async () => { if (await save({ name: f.name, email: f.email || null, city: f.city || null, interest: f.interest }))
        setOpen(false); }}>Save</Button>
          </div>
        </div>
      </Modal>
    </>);
}
