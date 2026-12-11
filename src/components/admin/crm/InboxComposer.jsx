'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/admin/ui';
import { postJson } from './LeadActions';

/** Re-fetch the page every few seconds so new messages appear without a reload. */
export function AutoRefresh({ seconds = 20 }) {
    const router = useRouter();
    useEffect(() => {
        const t = setInterval(() => {
            if (document.visibilityState === 'visible')
                router.refresh();
        }, seconds * 1000);
        return () => clearInterval(t);
    }, [router, seconds]);
    return null;
}

export function InboxComposer({ leadId, windowOpen, templates, disabled }) {
    const router = useRouter();
    const [text, setText] = useState('');
    const [tpl, setTpl] = useState(templates[0] ?? '');
    const [busy, setBusy] = useState(false);
    async function send(body) {
        setBusy(true);
        try {
            await postJson('/api/admin/crm/whatsapp', { leadId, ...body });
            setText('');
            router.refresh();
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (<div className="border-t border-admin-card-border">
      {!windowOpen && (<p className="bg-[#FFF4DC] px-4 py-2 font-body text-xs text-[#7A4B00]">
          The guest has not written in the last 24 hours. WhatsApp only allows an approved template now.
        </p>)}
      <div className="flex flex-wrap gap-2 p-3">
        {windowOpen ? (<>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} disabled={disabled} placeholder="Type a reply…" aria-label="Reply" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && text.trim()) {
                e.preventDefault();
                send({ text });
            } }} className="min-w-[220px] flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 py-2 font-body text-sm"/>
            <Button onClick={() => send({ text })} disabled={!text.trim() || disabled} loading={busy}>Send</Button>
          </>) : (<>
            <input list="wa-templates" value={tpl} onChange={(e) => setTpl(e.target.value.trim())} disabled={disabled} placeholder="Template name, e.g. missed_your_call" aria-label="Template name" className="h-10 min-w-[220px] flex-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-body text-sm"/>
            <datalist id="wa-templates">{templates.map((t) => <option key={t} value={t}/>)}</datalist>
            <Button onClick={() => send({ template: { name: tpl, language: 'en' } })} disabled={!tpl || disabled} loading={busy}>Send template</Button>
          </>)}
      </div>
    </div>);
}
