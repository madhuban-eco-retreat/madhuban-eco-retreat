# Sales & Marketing CRM: setup guide

The CRM lives in the admin panel at **/admin/crm**. Everything that talks to
Meta, Google or WhatsApp starts **switched off**. Each part is switched on in
**CRM settings** once its account is connected. You can do the steps in any
order; steps 1 to 3 are enough to start using the CRM with imported leads,
website enquiries and abandoned bookings.

## 1. Create the database tables (once)

Open Supabase › SQL editor, paste `supabase/migrations/20261211_crm.sql`, run
it. It is safe to run again. It only adds new `crm_*` tables; booking tables
are not touched.

## 2. Add the team

1. Each salesperson needs an admin-panel login (a row in `user_profiles`, as
   for the rest of the panel). For sales staff use panel role `read_only`, so
   they cannot change bookings.
2. In **CRM › CRM settings › Team and roles**, give each person a CRM role:

| CRM role | Sees | Can |
| --- | --- | --- |
| Owner / Admin | Everything | Settings, team, import, download to Excel, campaigns |
| Sales manager | All leads, chats, calls, reports | Reassign leads; download only if allowed in settings |
| Sales executive | Only their own leads, plus new unassigned ones | Call, WhatsApp, notes, stages, follow-ups |
| Marketing | All leads read-only, phone numbers partly hidden | Campaigns, reports |
| Front desk | Leads (search), inbox, calls | Reply on WhatsApp |

Panel admins with no CRM role are Owners; front desk users are Front desk.
Tick **Gets new leads** for people who should receive new leads in turn.

## 3. Import your existing leads

**CRM › Import leads**:

- **Excel:** File › Save as › CSV, then upload the CSV.
- **Google Sheet (e.g. the Meta lead sheet):** share the sheet as Viewer with
  the service account email shown on the screen, paste the link, pick a tab.
  Import each tab (Resort Booking, Day Outing, Hiking) separately.

The same phone number becomes one lead. Rows already imported are skipped, so
running an import twice is safe. `Status` maps to stages (Talked → Contacted,
Advance paid → Booked, Lost → Lost), `Called by` assigns the lead to the team
member with that name, and Remark / Follow up columns become notes.

## 4. Background jobs (every 15 minutes)

Abandoned bookings, guest messages and campaigns run from
`/api/cron/crm`. Vercel's free plan only runs its own cron once a day, so use
a free scheduler:

1. Set `CRON_SECRET` in Vercel (it already exists for the reminder email).
2. At [cron-job.org](https://cron-job.org) (free) create a job:
   URL `https://www.madhubanecoretreat.com/api/cron/crm`, every 15 minutes,
   header `Authorization: Bearer <CRON_SECRET>`.

## 5. Phone call log (free, no recordings)

Logs every missed and incoming call on the business phone. Needs the business
SIM in an Android phone that stays on with internet.

1. In Vercel add `CRM_CALL_LOG_KEY` = a long random string.
2. On the phone install **MacroDroid** (free).
3. Macro 1: Trigger **Call Missed** (any number) → Action **HTTP Request**:
   - Method `POST`, URL `https://www.madhubanecoretreat.com/api/crm/webhooks/call-log`
   - Header `x-crm-key: <CRM_CALL_LOG_KEY>`
   - Body (JSON): `{"phone":"{call_number}","type":"missed"}`
4. Macro 2: Trigger **Call Active → Incoming** → same action with
   `"type":"incoming"`.
5. Switch on **Phone call log** in CRM settings. Missed calls now appear on the
   Today screen until someone calls back.

## 6. Meta lead forms (instant, replaces the Apps Script)

1. In [developers.facebook.com](https://developers.facebook.com), use (or create)
   a Business app linked to the Madhuban Business portfolio.
2. Add the **Webhooks** product. Object **Page**, callback URL
   `https://www.madhubanecoretreat.com/api/crm/webhooks/meta`, verify token =
   `META_VERIFY_TOKEN`. Subscribe to the `leadgen` field.
3. Subscribe the Facebook Page to the app (Graph API Explorer:
   `POST /{page-id}/subscribed_apps?subscribed_fields=leadgen`).
4. In Business Settings create a **System User**, give it the Page and the
   app, and generate a token with `leads_retrieval`, `pages_manage_metadata`,
   `pages_show_list`, `pages_read_engagement`.
5. Vercel env vars: `META_APP_SECRET` (App settings › Basic), `META_VERIFY_TOKEN`
   (any long random string), `META_PAGE_ACCESS_TOKEN` (the System User token).
6. Switch on **Meta lead forms** in CRM settings. Use Meta's
   [Lead Ads Testing Tool](https://developers.facebook.com/tools/lead-ads-testing)
   to send a test lead.

The Google Sheet Apps Script can keep running as a backup copy.

## 7. WhatsApp (inbox, auto message, guest messages, campaigns)

1. In WhatsApp Manager connect the official business number to the Cloud API
   using **coexistence** (keeps the WhatsApp Business app working on the phone
   and copies up to 6 months of chats).
2. In the same Meta app, Webhooks › object **WhatsApp Business Account**, same
   callback URL and verify token as above, subscribe to `messages`.
3. Vercel env vars: `WHATSAPP_ACCESS_TOKEN` (System User token with
   `whatsapp_business_messaging` and `whatsapp_business_management`),
   `WHATSAPP_PHONE_NUMBER_ID`.
4. Create and get approval for these templates (language English, `en`). The
   numbers in braces are filled in by the CRM:

| Template name | Category | Body values |
| --- | --- | --- |
| `missed_your_call` | Utility | {{1}} first name |
| `booking_confirmation` | Utility | {{1}} name, {{2}} room, {{3}} check-in, {{4}} check-out, {{5}} booking ref, {{6}} amount |
| `stay_reminder` | Utility | {{1}} name, {{2}} check-in date, {{3}} room |
| `checkin_welcome` | Utility | {{1}} name, {{2}} room, {{3}} Google Maps link; quick replies "Before 12", "12 – 3 PM", "After 3 PM" |
| `checkout_review` | Utility or Marketing | {{1}} name, {{2}} Google review link, {{3}} TripAdvisor link |
| Campaign templates | Marketing | {{1}} first name |

Template names can be changed on the Guest messages screen.

5. In CRM settings add the Google Maps, Google review and TripAdvisor links,
   then switch on **WhatsApp inbox**, and when ready **Auto WhatsApp when a
   lead does not answer**, **Guest messages** and **Bulk WhatsApp campaigns**.

Costs are Meta's charges only: about ₹0.86 per marketing message and ₹0.12 per
utility message, plus 18% GST. A new account can message 250 different people
a day; this rises to 2,000 after Meta Business Verification.

## 8. Google Ads lead forms (optional)

In Google Ads › your lead form asset › Lead delivery › Webhook integration:
URL `https://www.madhubanecoretreat.com/api/crm/webhooks/google-ads`, key =
`GOOGLE_ADS_WEBHOOK_KEY` (set the same value in Vercel). Click "Send test
data", then switch on **Google Ads lead forms**. Website visitors who came from
a Google ad are tagged Google Ads automatically, without this step.

## Environment variables

| Variable | Needed for |
| --- | --- |
| `CRON_SECRET` | Background jobs |
| `CRM_CALL_LOG_KEY` | Phone call log |
| `META_APP_SECRET`, `META_VERIFY_TOKEN` | Meta webhook (lead forms and WhatsApp) |
| `META_PAGE_ACCESS_TOKEN` | Meta lead forms |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp |
| `GOOGLE_ADS_WEBHOOK_KEY` | Google Ads lead forms |
| `META_GRAPH_VERSION` | Optional, defaults to v24.0 |
