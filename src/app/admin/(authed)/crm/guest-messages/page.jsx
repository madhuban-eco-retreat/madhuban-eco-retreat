import { redirect } from 'next/navigation';
import { getCrmContext } from '@/lib/crm/context';
import { istDate } from '@/lib/crm/automation';
import { Card } from '@/components/admin/ui';
import { PageHeader, OffNotice, fmtWhen } from '@/components/admin/crm/bits';
import { JourneyStep, SkipButton } from '@/components/admin/crm/JourneyClient';

export const metadata = { title: 'Guest messages — Sales CRM' };
export const dynamic = 'force-dynamic';

// What each step says and which {{n}} values the Meta template must use.
const COPY = {
    confirmation: {
        when: 'On booking', buttons: [],
        preview: 'Namaste {{1}}! Your stay at Madhuban Eco Retreat is confirmed.\n{{2}} · {{3}} to {{4}}\nBooking {{5}} · {{6}} paid. We look forward to hosting you.',
        params: 'Template values: {{1}} first name, {{2}} room, {{3}} check-in, {{4}} check-out, {{5}} booking ref, {{6}} amount. Utility, about ₹0.12.',
    },
    reminder: {
        when: '2 days before, 10 AM', buttons: ['Call us'],
        preview: 'Hi {{1}}, only 2 days to go! Check-in is from 12 noon on {{2}} ({{3}}).\nNights are cool, so carry something warm. Reply here for a bonfire or trek.',
        params: 'Template values: {{1}} first name, {{2}} check-in date, {{3}} room. Utility, about ₹0.12.',
    },
    welcome: {
        when: 'Check-in day, 8 AM', buttons: ['Before 12', '12 – 3 PM', 'After 3 PM'],
        preview: 'Good morning {{1}}, we are getting {{2}} ready for you!\nLocation: {{3}}\nAbout what time will you reach?',
        params: 'Template values: {{1}} first name, {{2}} room, {{3}} Google Maps link (from CRM settings). Quick-reply buttons for arrival time; replies land in the inbox. Utility, about ₹0.12.',
    },
    review: {
        when: 'Check-out day, 8 PM', buttons: ['Review on Google', 'Review on TripAdvisor'],
        preview: 'Hi {{1}}, hope you reached home safely! Thank you for staying with us.\nIf you enjoyed Madhuban, a quick review means a lot to our small team:\nGoogle: {{2}}\nTripAdvisor: {{3}}',
        params: 'Template values: {{1}} first name, {{2}} Google review link, {{3}} TripAdvisor link (from CRM settings). Meta may count this as marketing, up to ₹0.86.',
    },
};

export default async function GuestMessagesPage() {
    const ctx = await getCrmContext();
    if (!ctx.can('view_journey'))
        redirect('/admin/crm');
    const db = ctx.db;
    const [{ data: steps }, { data: upcoming }, { data: log }] = await Promise.all([
        db.from('crm_journey_steps').select('*').order('step_key'),
        db.from('bookings').select('id, booking_ref, checkin, checkout, status, guests!guest_id ( name, mobile ), rooms!room_id ( name )')
            .in('status', ['CONFIRMED', 'CHECKED_IN']).gte('checkout', istDate(0)).lte('checkin', istDate(3)).order('checkin').limit(60),
        db.from('crm_journey_log').select('booking_id, step_key, status, error, created_at').order('created_at', { ascending: false }).limit(300),
    ]);
    const order = ['confirmation', 'reminder', 'welcome', 'review'];
    const stepRows = order.map((k) => ({ ...(steps ?? []).find((s) => s.step_key === k), ...COPY[k] })).filter((s) => s.step_key);
    const logKey = new Map((log ?? []).map((l) => [`${l.booking_id}|${l.step_key}`, l]));
    const one = (v) => (Array.isArray(v) ? v[0] : v);
    const today = istDate(0);
    const queue = [];
    for (const b of upcoming ?? []) {
        const items = [
            ['reminder', b.checkin === istDate(2) ? 'Today 10:00 AM' : b.checkin === istDate(3) ? 'Tomorrow 10:00 AM' : null],
            ['welcome', b.checkin === today ? 'Today 8:00 AM' : b.checkin === istDate(1) ? 'Tomorrow 8:00 AM' : null],
            ['review', b.checkout === today ? 'Today 8:00 PM' : b.checkout === istDate(1) ? 'Tomorrow 8:00 PM' : null],
        ];
        for (const [k, when] of items) {
            if (!when)
                continue;
            const l = logKey.get(`${b.id}|${k}`);
            if (l && l.status !== 'skipped')
                continue;
            queue.push({ b, k, when, skipped: l?.status === 'skipped' });
        }
    }
    const s = ctx.settings;

    return (<div className="space-y-5">
      <PageHeader title="Guest messages" subtitle="Sent automatically on WhatsApp for every confirmed booking, filled in with the guest's name, room and dates."/>
      {(!s.journey_enabled || !s.whatsapp_enabled) && (<OffNotice canChange={ctx.can('manage_settings')}>
          Guest messages are built but switched off. Each message needs an approved Meta template; then switch on WhatsApp and Guest messages in CRM settings.
        </OffNotice>)}
      <div className="grid gap-4 lg:grid-cols-2">
        {stepRows.map((st) => <JourneyStep key={st.step_key} step={st} canManage={ctx.can('manage_journey')}/>)}
      </div>

      <Card>
        <h2 className="mb-3 font-display text-xl text-charcoal">Going out next</h2>
        {queue.length === 0 && <p className="font-body text-sm text-charcoal/60">Nothing in the next two days.</p>}
        <ul className="divide-y divide-admin-card-border">
          {queue.map(({ b, k, when, skipped }) => (<li key={`${b.id}-${k}`} className="flex flex-wrap items-center gap-3 py-3 font-body text-sm">
              <span className="w-40 font-semibold">{when}</span>
              <span className="min-w-[180px] flex-1">{one(b.guests)?.name ?? 'Guest'} · {one(b.rooms)?.name ?? ''} · {b.booking_ref}</span>
              <span className="text-charcoal/70">{COPY[k] && stepRows.find((x) => x.step_key === k)?.label}</span>
              <SkipButton bookingId={b.id} stepKey={k} skipped={skipped}/>
            </li>))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl text-charcoal">Recently sent</h2>
        {(log ?? []).length === 0 && <p className="font-body text-sm text-charcoal/60">Nothing sent yet.</p>}
        <ul className="divide-y divide-admin-card-border">
          {(log ?? []).slice(0, 30).map((l) => (<li key={`${l.booking_id}-${l.step_key}`} className="flex flex-wrap gap-3 py-2 font-body text-sm">
              <span className="w-40 text-charcoal/70">{fmtWhen(l.created_at)}</span>
              <span className="flex-1">{stepRows.find((x) => x.step_key === l.step_key)?.label}</span>
              <span className={l.status === 'failed' ? 'font-semibold text-[#B42318]' : 'text-charcoal/70'}>{l.status}{l.error ? `: ${l.error}` : ''}</span>
            </li>))}
        </ul>
      </Card>
    </div>);
}
