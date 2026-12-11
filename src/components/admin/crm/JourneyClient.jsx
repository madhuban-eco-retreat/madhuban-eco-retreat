'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, Toggle, Button } from '@/components/admin/ui';
import { postJson } from './LeadActions';

export function JourneyStep({ step, canManage }) {
    const router = useRouter();
    const [name, setName] = useState(step.template_name);
    const [busy, setBusy] = useState(false);
    async function save(patch) {
        setBusy(true);
        try {
            await postJson('/api/admin/crm/journey', { action: 'step', step_key: step.step_key, ...patch });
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
    return (<Card className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="rounded-full bg-forest-green/10 px-2.5 py-0.5 font-body text-xs font-semibold text-forest-green">{step.when}</span>
        <h3 className="flex-1 font-body text-[15px] font-semibold text-charcoal">{step.label}</h3>
        <Toggle checked={step.enabled} disabled={!canManage || busy} onChange={(v) => save({ enabled: v })} label={step.enabled ? 'On' : 'Off'}/>
      </div>
      <div className="rounded-xl bg-[#F4F0E6] p-3">
        <p className="whitespace-pre-line rounded-xl bg-[#DDF0E0] px-3 py-2 font-body text-sm leading-relaxed">{step.preview}</p>
        {step.buttons?.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{step.buttons.map((b) => <span key={b} className="rounded-full border border-admin-card-border bg-white px-2 py-0.5 font-body text-xs text-[#1D4E9E]">{b}</span>)}</div>}
      </div>
      <p className="font-body text-xs text-charcoal/60">{step.params}</p>
      {canManage && (<div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value.trim())} aria-label="Meta template name" className="h-9 flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-mono text-xs"/>
          <Button size="sm" variant="secondary" disabled={name === step.template_name} loading={busy} onClick={() => save({ template_name: name })}>Save name</Button>
        </div>)}
    </Card>);
}

export function SkipButton({ bookingId, stepKey, skipped }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    return (<Button size="sm" variant="secondary" loading={busy} onClick={async () => {
            setBusy(true);
            try {
                await postJson('/api/admin/crm/journey', { action: 'skip', booking_id: bookingId, step_key: stepKey, undo: skipped });
                router.refresh();
            }
            catch (e) {
                toast.error(e.message);
            }
            finally {
                setBusy(false);
            }
        }}>{skipped ? 'Skipped · undo' : 'Skip for this guest'}</Button>);
}
