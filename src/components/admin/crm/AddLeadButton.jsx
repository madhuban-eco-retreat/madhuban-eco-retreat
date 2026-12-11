'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { Modal, Input, Select, Button } from '@/components/admin/ui';
import { INTERESTS } from '@/lib/crm/core.mjs';
import { postJson } from './LeadActions';

const SOURCE_OPTIONS = [
    { value: 'manual', label: 'Phone enquiry / other' },
    { value: 'walk_in', label: 'Walk-in' },
    { value: 'referral', label: 'Referral' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'ota', label: 'OTA (MakeMyTrip, Booking.com…)' },
];

export function AddLeadButton() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: '', phone: '', city: '', interest: 'resort', source: 'manual', note: '' });
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    async function submit(e) {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await postJson('/api/admin/crm/leads', form);
            toast.success(res.created ? 'Lead added' : 'This number is already a lead. Note added to it.');
            setOpen(false);
            router.push(`/admin/crm/leads/${res.id}`);
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setSaving(false);
        }
    }
    return (<>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" aria-hidden="true"/> Add lead</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a lead">
        <form onSubmit={submit} className="space-y-4">
          <Input label="Name" required value={form.name} onChange={set('name')} autoComplete="off"/>
          <Input label="Phone" required type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="98270 41210"/>
          <Input label="City" value={form.city} onChange={set('city')}/>
          <Select label="Interested in" value={form.interest} onChange={set('interest')} options={Object.entries(INTERESTS).map(([value, label]) => ({ value, label }))}/>
          <Select label="Where did they come from?" value={form.source} onChange={set('source')} options={SOURCE_OPTIONS}/>
          <textarea value={form.note} onChange={set('note')} rows={3} placeholder="Note: dates, people, budget…" aria-label="Note" className="w-full rounded-xl border border-admin-card-border bg-admin-card-bg px-3 py-2 font-body text-sm"/>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save lead</Button>
          </div>
        </form>
      </Modal>
    </>);
}
