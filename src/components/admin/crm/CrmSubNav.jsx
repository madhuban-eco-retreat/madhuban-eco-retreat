'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function CrmSubNav({ items, badges = {} }) {
    const pathname = usePathname();
    return (<nav aria-label="CRM sections" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
      {items.map((item) => {
            const active = item.href === '/admin/crm' ? pathname === '/admin/crm' : pathname.startsWith(item.href);
            return (<Link key={item.href} href={item.href} className={cn('inline-flex h-10 flex-shrink-0 items-center gap-2 rounded-xl px-4 font-body text-sm transition-colors', active ? 'bg-forest-green text-ivory font-medium' : 'text-charcoal/80 hover:bg-charcoal/5')}>
            {item.label}
            {badges[item.key] > 0 && (<span className="rounded-full bg-[#C7552F] px-2 py-0.5 text-[11px] font-semibold text-white">{badges[item.key]}</span>)}
          </Link>);
        })}
    </nav>);
}
