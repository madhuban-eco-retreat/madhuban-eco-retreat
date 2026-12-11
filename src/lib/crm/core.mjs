// @ts-check
/**
 * CRM rules that need no database: labels, phone matching, who may do what,
 * CSV in and out, and turning outside lead formats (Meta, Google Ads, the old
 * Google Sheet) into one lead shape.
 *
 * Kept free of imports so `npm test` can exercise it directly.
 */

// ── Labels ──────────────────────────────────────────────────────────────────

export const STAGES = [
  { key: "new", label: "New", tone: "info" },
  { key: "contacted", label: "Contacted", tone: "neutral" },
  { key: "interested", label: "Interested", tone: "pending" },
  { key: "quote_sent", label: "Quote sent", tone: "pending" },
  { key: "booked", label: "Booked", tone: "confirmed" },
  { key: "not_answering", label: "Not answering", tone: "cancelled" },
  { key: "lost", label: "Lost", tone: "neutral" },
];
export const STAGE_KEYS = STAGES.map((s) => s.key);
export const stageLabel = (k) => STAGES.find((s) => s.key === k)?.label ?? k;
export const stageTone = (k) => STAGES.find((s) => s.key === k)?.tone ?? "neutral";

export const SOURCES = {
  meta: "Meta ad",
  website: "Website",
  google_ads: "Google Ads",
  booking_abandoned: "Left booking",
  call: "Call",
  whatsapp: "WhatsApp",
  manual: "Added by staff",
  import: "Imported",
  referral: "Referral",
  walk_in: "Walk-in",
  ota: "OTA",
};
export const SOURCE_KEYS = Object.keys(SOURCES);
export const sourceLabel = (k) => SOURCES[k] ?? k;

export const INTERESTS = {
  resort: "Resort stay",
  day_outing: "Day Outing",
  hiking: "Hiking",
  event: "Event / group",
  other: "Other",
};
export const INTEREST_KEYS = Object.keys(INTERESTS);
export const interestLabel = (k) => INTERESTS[k] ?? k;

export const LOST_REASONS = [
  "Price too high",
  "Dates not available",
  "Booked elsewhere",
  "Not reachable",
  "Just enquiring",
  "Other",
];

export const CALL_OUTCOMES = {
  answered: "Answered",
  not_answered: "Not answered",
  busy: "Busy",
  wrong_number: "Wrong number",
};

/** After this many unanswered calls a lead moves to "Not answering". */
export const MAX_CALL_ATTEMPTS = 3;

// ── Phone numbers ───────────────────────────────────────────────────────────

/**
 * Digits with country code, e.g. "919827041210", or null when it cannot be a
 * phone number. Indian 10-digit mobiles get 91 in front; a leading 0 (trunk
 * prefix) is dropped. Meta exports prefix numbers with "p:", which is ignored.
 * @param {unknown} raw
 * @returns {string | null}
 */
export function normalizePhone(raw) {
  if (raw === null || raw === undefined) return null;
  let digits = String(raw).replace(/^p:/i, "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) {
    if (!/^[6-9]/.test(digits)) return null;
    return `91${digits}`;
  }
  if (digits.length < 11 || digits.length > 15) return null;
  return digits;
}

/** "+91 98270 41210" for display. */
export function formatPhone(phone) {
  if (!phone) return "";
  if (phone.length === 12 && phone.startsWith("91")) {
    return `+91 ${phone.slice(2, 7)} ${phone.slice(7)}`;
  }
  return `+${phone}`;
}

/** "+91 98xxx xx210" for roles that must not see full numbers. */
export function maskPhone(phone) {
  if (!phone) return "";
  const f = formatPhone(phone);
  const tail = phone.slice(-3);
  return `${f.slice(0, 6)}xxx xx${tail}`;
}

// ── Roles and permissions ───────────────────────────────────────────────────

export const CRM_ROLES = {
  owner: "Owner / Admin",
  manager: "Sales manager",
  sales: "Sales executive",
  marketing: "Marketing",
  front_desk: "Front desk",
};

/**
 * The CRM role for a signed-in panel user.
 * @param {{ panelRole: string | null, member: { crm_role: string, is_active: boolean } | null }} input
 * @returns {string | null}
 */
export function resolveCrmRole({ panelRole, member }) {
  if (member) return member.is_active ? member.crm_role : null;
  if (panelRole === "admin") return "owner";
  if (panelRole === "front_desk") return "front_desk";
  return null;
}

const PERMS = {
  view_today: ["owner", "manager", "sales"],
  view_leads: ["owner", "manager", "sales", "marketing", "front_desk"],
  view_all_leads: ["owner", "manager", "marketing", "front_desk"],
  edit_leads: ["owner", "manager", "sales"],
  reassign_leads: ["owner", "manager"],
  see_full_phone: ["owner", "manager", "sales", "front_desk"],
  export_leads: ["owner"],
  import_leads: ["owner"],
  view_inbox: ["owner", "manager", "sales", "front_desk"],
  send_whatsapp: ["owner", "manager", "sales", "front_desk"],
  view_calls: ["owner", "manager", "sales", "front_desk"],
  view_journey: ["owner", "manager"],
  manage_journey: ["owner"],
  view_campaigns: ["owner", "manager", "marketing"],
  manage_campaigns: ["owner", "marketing"],
  view_reports: ["owner", "manager", "marketing"],
  manage_settings: ["owner"],
};

/**
 * @param {string | null} role
 * @param {keyof typeof PERMS} action
 * @param {{ managerCanExport?: boolean }} [opts]
 */
export function crmCan(role, action, opts = {}) {
  if (!role) return false;
  if (action === "export_leads" && role === "manager" && opts.managerCanExport) return true;
  return (PERMS[action] ?? []).includes(role);
}

/** CRM menu entries, in order, for a role. */
export function crmNav(role) {
  const items = [
    { key: "today", label: "Today", href: "/admin/crm", perm: "view_today" },
    { key: "leads", label: "Leads", href: "/admin/crm/leads", perm: "view_leads" },
    { key: "inbox", label: "WhatsApp inbox", href: "/admin/crm/inbox", perm: "view_inbox" },
    { key: "calls", label: "Calls", href: "/admin/crm/calls", perm: "view_calls" },
    { key: "journey", label: "Guest messages", href: "/admin/crm/guest-messages", perm: "view_journey" },
    { key: "campaigns", label: "Campaigns", href: "/admin/crm/campaigns", perm: "view_campaigns" },
    { key: "reports", label: "Reports", href: "/admin/crm/reports", perm: "view_reports" },
    { key: "import", label: "Import leads", href: "/admin/crm/import", perm: "import_leads" },
    { key: "settings", label: "CRM settings", href: "/admin/crm/settings", perm: "manage_settings" },
  ];
  // @ts-ignore perm keys are PERMS keys
  return items.filter((i) => crmCan(role, i.perm));
}

// ── Assignment ──────────────────────────────────────────────────────────────

/**
 * Who gets the next new lead. Round robin = whoever was assigned longest ago.
 * By interest = the same, among people who handle that interest (or all).
 * @param {Array<{ user_id: string, receives_leads: boolean, is_active: boolean, lead_interests: string[], last_assigned_at: string | null }>} members
 * @param {string} mode
 * @param {string} interest
 * @returns {string | null}
 */
export function pickAssignee(members, mode, interest) {
  if (mode === "none") return null;
  let pool = members.filter((m) => m.is_active && m.receives_leads);
  if (mode === "by_interest") {
    const matching = pool.filter((m) => !m.lead_interests?.length || m.lead_interests.includes(interest));
    if (matching.length) pool = matching;
  }
  if (!pool.length) return null;
  const sorted = [...pool].sort((a, b) => {
    const ta = a.last_assigned_at ? Date.parse(a.last_assigned_at) : 0;
    const tb = b.last_assigned_at ? Date.parse(b.last_assigned_at) : 0;
    return ta - tb || a.user_id.localeCompare(b.user_id);
  });
  return sorted[0].user_id;
}

// ── Interest guessing ───────────────────────────────────────────────────────

/** Map free text (campaign, form, tab, package) to an interest key. */
export function guessInterest(...texts) {
  const t = texts.filter(Boolean).join(" ").toLowerCase();
  if (/hik|trek|camp/.test(t)) return "hiking";
  if (/day ?out|picnic|school|corporate|one ?day/.test(t)) return "day_outing";
  if (/resort|stay|room|cottage|night|suite|villa/.test(t)) return "resort";
  if (/wedding|event|party|group|birthday/.test(t)) return "event";
  return "other";
}

// ── CSV ─────────────────────────────────────────────────────────────────────

/**
 * Parse CSV text (Excel "Save as CSV" or a Google Sheets download) into rows of
 * strings. Handles quotes, escaped quotes, commas and newlines inside quotes,
 * CRLF, a UTF-8 BOM, and semicolon-separated files from some Excel locales.
 * @param {string} text
 * @returns {string[][]}
 */
export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** A cell Excel would run as a formula gets an apostrophe in front. */
function csvCell(v) {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV text that Excel opens with Indian characters intact (UTF-8 BOM).
 * @param {string[]} headers
 * @param {unknown[][]} rows
 */
export function toCsv(headers, rows) {
  return "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

// ── Import mapping ──────────────────────────────────────────────────────────

const HEADER_ALIASES = {
  name: ["name", "full name", "full_name", "guest name", "customer name", "lead name"],
  phone: ["phone", "phone number", "phone_number", "mobile", "mobile number", "contact", "contact number", "whatsapp", "number"],
  email: ["email", "email address", "e-mail"],
  city: ["city", "location"],
  campaign: ["campaign", "campaign name", "campaign_name", "source tab", "tab"],
  interest: ["package / interest", "package", "interest", "stay type", "staytype"],
  datePlanned: ["date planned", "checkin", "check-in", "preferred date", "date of visit"],
  people: ["people", "guests", "group size", "no of people", "pax"],
  advance: ["advance ok?", "advance ok"],
  calledBy: ["called by", "owner", "assigned to", "salesperson"],
  firstCall: ["first call time"],
  status: ["status", "stage", "lead status"],
  remark: ["remark", "remarks", "notes", "note", "comment", "comments"],
  followUp1: ["follow up 1", "follow ups", "follow up", "followup", "follow-up"],
  followUp2: ["follow up 2"],
  lostReason: ["lost reason"],
  leadId: ["lead id", "lead_id", "id"],
  date: ["date", "created time", "created_time", "timestamp", "created at", "created"],
  formName: ["form name", "form_name"],
  platform: ["platform"],
  adName: ["ad name", "ad_name"],
  adSet: ["ad set", "adset name", "adset_name"],
  source: ["source", "lead source", "utmsource"],
};

/**
 * Which column holds which field, from a header row.
 * @param {string[]} headers
 * @returns {Record<string, number>}
 */
export function mapHeaders(headers) {
  const norm = headers.map((h) => h.trim().toLowerCase().replace(/\s+/g, " "));
  /** @type {Record<string, number>} */
  const out = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const idx = norm.findIndex((h) => aliases.includes(h));
    if (idx !== -1) out[field] = idx;
  }
  return out;
}

const STATUS_MAP = {
  new: "new",
  talked: "contacted",
  contacted: "contacted",
  "call back": "contacted",
  callback: "contacted",
  interested: "interested",
  hot: "interested",
  warm: "interested",
  "quote sent": "quote_sent",
  quoted: "quote_sent",
  "advance paid": "booked",
  booked: "booked",
  converted: "booked",
  confirmed: "booked",
  lost: "lost",
  "not interested": "lost",
  junk: "lost",
  "not answering": "not_answering",
  "not answered": "not_answering",
  "no answer": "not_answering",
  rnr: "not_answering",
  "switched off": "not_answering",
};

export function mapStatus(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return "new";
  return STATUS_MAP[s] ?? (STAGE_KEYS.includes(s) ? s : "new");
}

const SOURCE_MAP = { fb: "meta", ig: "meta", facebook: "meta", instagram: "meta", meta: "meta", google: "google_ads", website: "website", whatsapp: "whatsapp", referral: "referral" };

/**
 * Turn one spreadsheet row into a lead plus the notes to put on its timeline.
 * Returns null when the row has no usable phone number.
 * @param {string[]} row
 * @param {Record<string, number>} map
 * @param {{ tabName?: string }} [ctx]
 */
export function rowToLead(row, map, ctx = {}) {
  const get = (f) => (map[f] === undefined ? "" : String(row[map[f]] ?? "").trim());
  const phone = normalizePhone(get("phone"));
  if (!phone) return null;
  const campaign = get("campaign");
  const platform = get("platform").toLowerCase();
  const sourceRaw = get("source").toLowerCase();
  const leadId = get("leadId");
  const source = SOURCE_MAP[platform] ?? SOURCE_MAP[sourceRaw] ?? (leadId.startsWith("l:") ? "meta" : "import");
  const answers = [
    ["City", get("city")],
    ["Package / interest", get("interest")],
    ["Date planned", get("datePlanned")],
    ["People", get("people")],
    ["Advance OK?", get("advance")],
    ["Form", get("formName")],
    ["Ad", [get("adName"), get("adSet")].filter(Boolean).join(" · ")],
  ].filter(([, a]) => a).map(([q, a]) => ({ q, a }));
  const notes = [
    get("firstCall") && `First call: ${get("firstCall")}`,
    get("remark") && `Remark: ${get("remark")}`,
    get("followUp1") && `Follow up: ${get("followUp1")}`,
    get("followUp2") && `Follow up 2: ${get("followUp2")}`,
  ].filter(Boolean);
  const stage = mapStatus(get("status"));
  return {
    lead: {
      name: get("name") || "Unknown",
      phone,
      email: get("email") || null,
      city: get("city") || null,
      interest: guessInterest(campaign, get("interest"), get("formName"), ctx.tabName),
      source,
      source_detail: campaign || get("formName") || ctx.tabName || null,
      stage,
      lost_reason: stage === "lost" ? get("lostReason") || null : null,
      form_answers: answers,
      external_ids: leadId ? { [source === "meta" ? "meta_lead_id" : "import_id"]: leadId } : {},
    },
    calledBy: get("calledBy") || null,
    createdAt: parseLooseDate(get("date")),
    notes,
  };
}

/**
 * Dates as people type them in India: dd/mm/yyyy [hh:mm], ISO, or anything
 * Date.parse understands. Returns an ISO string or null.
 */
export function parseLooseDate(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?$/i);
  if (m) {
    const [, d, mo, yRaw, hRaw, mi, se, ap] = m;
    const y = yRaw.length === 2 ? 2000 + Number(yRaw) : Number(yRaw);
    let h = hRaw ? Number(hRaw) : 0;
    if (ap) h = (h % 12) + (ap.toLowerCase() === "pm" ? 12 : 0);
    // Sheet times are IST; store as UTC.
    const utc = Date.UTC(y, Number(mo) - 1, Number(d), h, Number(mi ?? 0), Number(se ?? 0)) - 330 * 60000;
    const dt = new Date(utc);
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

// ── Meta and Google Ads lead payloads ───────────────────────────────────────

/**
 * Meta Graph API lead ({ id, created_time, field_data: [{ name, values }] })
 * to our lead shape.
 * @param {{ id: string, created_time?: string, field_data?: Array<{ name: string, values: string[] }>, campaign_name?: string, ad_name?: string, adset_name?: string, form_name?: string, platform?: string }} lead
 */
export function metaLeadToLead(lead) {
  const fields = Object.fromEntries((lead.field_data ?? []).map((f) => [f.name.toLowerCase(), (f.values ?? []).join(", ")]));
  const pick = (...keys) => keys.map((k) => fields[k]).find(Boolean) ?? "";
  const known = new Set(["full_name", "first_name", "last_name", "phone_number", "phone", "email", "city"]);
  const answers = Object.entries(fields)
    .filter(([k, v]) => !known.has(k) && v)
    .map(([k, v]) => ({ q: k.replace(/_/g, " ").replace(/\?$/, "").replace(/^\w/, (c) => c.toUpperCase()), a: v }));
  if (lead.form_name) answers.push({ q: "Form", a: lead.form_name });
  if (lead.ad_name) answers.push({ q: "Ad", a: [lead.ad_name, lead.adset_name].filter(Boolean).join(" · ") });
  const name = pick("full_name") || [pick("first_name"), pick("last_name")].filter(Boolean).join(" ");
  return {
    name: name || "Unknown",
    phone: normalizePhone(pick("phone_number", "phone")),
    email: pick("email") || null,
    city: pick("city") || null,
    interest: guessInterest(lead.campaign_name, lead.form_name, lead.ad_name),
    source: "meta",
    source_detail: [lead.campaign_name, lead.form_name].filter(Boolean).join(" · ") || null,
    form_answers: answers,
    external_ids: { meta_lead_id: lead.id },
    created_at: lead.created_time ? new Date(lead.created_time).toISOString() : undefined,
  };
}

/**
 * Google Ads lead-form webhook body to our lead shape.
 * @param {{ lead_id?: string, campaign_id?: string | number, form_id?: string | number, gcl_id?: string, user_column_data?: Array<{ column_id?: string, column_name?: string, string_value?: string }> }} body
 */
export function googleLeadToLead(body) {
  const cols = body.user_column_data ?? [];
  const byId = Object.fromEntries(cols.map((c) => [String(c.column_id ?? "").toUpperCase(), c.string_value ?? ""]));
  const name = byId.FULL_NAME || [byId.FIRST_NAME, byId.LAST_NAME].filter(Boolean).join(" ");
  const known = new Set(["FULL_NAME", "FIRST_NAME", "LAST_NAME", "PHONE_NUMBER", "EMAIL", "CITY"]);
  const answers = cols
    .filter((c) => !known.has(String(c.column_id ?? "").toUpperCase()) && c.string_value)
    .map((c) => ({ q: c.column_name || String(c.column_id), a: String(c.string_value) }));
  return {
    name: name || "Unknown",
    phone: normalizePhone(byId.PHONE_NUMBER),
    email: byId.EMAIL || null,
    city: byId.CITY || null,
    interest: guessInterest(...answers.map((a) => a.a)),
    source: "google_ads",
    source_detail: body.campaign_id ? `Campaign ${body.campaign_id}` : null,
    form_answers: answers,
    external_ids: { google_lead_id: body.lead_id ?? null, gclid: body.gcl_id ?? null },
    utm: body.gcl_id ? { gclid: body.gcl_id } : {},
  };
}

// ── Follow-up presets ───────────────────────────────────────────────────────

/**
 * Turn a follow-up choice into a time. "Tomorrow 11 AM" etc. are in IST.
 * @param {string} preset  in_2_hours | tomorrow_11 | in_3_days | next_week | none
 * @param {Date} [now]
 * @returns {string | null}
 */
export function followUpAt(preset, now = new Date()) {
  const IST = 330 * 60000;
  const istMidnight = (daysAhead) => {
    const ist = new Date(now.getTime() + IST);
    return Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + daysAhead) - IST;
  };
  switch (preset) {
    case "in_2_hours": return new Date(now.getTime() + 2 * 3600000).toISOString();
    case "tomorrow_11": return new Date(istMidnight(1) + 11 * 3600000).toISOString();
    case "in_3_days": return new Date(istMidnight(3) + 11 * 3600000).toISOString();
    case "next_week": return new Date(istMidnight(7) + 11 * 3600000).toISOString();
    default: return null;
  }
}

/** Fill {{1}} {{2}} placeholders in a template preview. */
export function fillTemplate(text, params) {
  return String(text).replace(/\{\{(\d+)\}\}/g, (_, n) => params[Number(n) - 1] ?? "");
}
