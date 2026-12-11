import { Badge } from '@/components/admin/ui';
import { stageLabel, stageTone, sourceLabel } from '@/lib/crm/core.mjs';
import { cn } from '@/lib/utils';

const SOURCE_COLORS = {
    meta: 'bg-[#E6EEFB] text-[#1D4E9E]',
    website: 'bg-[#F1ECE0] text-[#5B4A22]',
    google_ads: 'bg-[#FDEBD8] text-[#8A4A0B]',
    booking_abandoned: 'bg-[#FBE3DC] text-[#9A3412]',
    call: 'bg-[#EDE7F6] text-[#4C2E8A]',
    whatsapp: 'bg-[#E3F1E4] text-[#1F5130]',
};

export function StageBadge({ stage }) {
    return <Badge variant={stageTone(stage)}>{stageLabel(stage)}</Badge>;
}

export function SourceChip({ source, className }) {
    return (<span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-body text-xs font-semibold', SOURCE_COLORS[source] ?? 'bg-admin-status-neutral-bg text-admin-status-neutral-fg', className)}>
      {sourceLabel(source)}
    </span>);
}

const IST = { timeZone: 'Asia/Kolkata' };

/** "Today 4:30 PM", "Yesterday 11:02 AM", "Mon 3:10 PM", "12 Dec 10:00 AM". */
export function fmtWhen(iso, now = new Date()) {
    if (!iso)
        return '';
    const d = new Date(iso);
    const day = (x) => x.toLocaleDateString('en-CA', IST);
    const time = d.toLocaleTimeString('en-IN', { ...IST, hour: 'numeric', minute: '2-digit' });
    const diffDays = Math.round((Date.parse(day(d)) - Date.parse(day(now))) / 86400000);
    if (diffDays === 0)
        return `Today ${time}`;
    if (diffDays === -1)
        return `Yesterday ${time}`;
    if (diffDays === 1)
        return `Tomorrow ${time}`;
    if (Math.abs(diffDays) < 7)
        return `${d.toLocaleDateString('en-IN', { ...IST, weekday: 'short' })} ${time}`;
    return `${d.toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'short' })} ${time}`;
}

export function PageHeader({ title, subtitle, children }) {
    return (<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="font-body text-xs uppercase tracking-widest text-muted-foreground">Sales CRM</p>
        <h1 className="mt-1 font-display text-3xl font-medium text-charcoal">{title}</h1>
        {subtitle && <p className="mt-1 font-body text-sm text-charcoal/70">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>);
}

/** Shown on screens whose feature is built but not switched on yet. */
export function OffNotice({ children, href = '/admin/crm/settings', canChange }) {
    return (<div className="mb-6 rounded-xl border border-[#F0D9A8] bg-[#FFF8E6] px-4 py-3 font-body text-sm text-[#7A4B00]">
      {children}{' '}
      {canChange && <a href={href} className="font-semibold underline underline-offset-4">Open CRM settings</a>}
    </div>);
}
