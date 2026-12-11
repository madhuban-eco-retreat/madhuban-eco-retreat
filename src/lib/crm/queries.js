import "server-only";
import { STAGE_KEYS, SOURCE_KEYS, INTEREST_KEYS, normalizePhone } from "./core.mjs";

/** Read lead-list filters from URL search params, keeping only known values. */
export function readLeadFilters(sp) {
  const get = (k) => {
    const v = sp?.[k];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] : "";
  };
  const stage = get("stage");
  const source = get("source");
  const interest = get("interest");
  const days = Number(get("days"));
  return {
    q: get("q").slice(0, 80),
    stage: STAGE_KEYS.includes(stage) ? stage : "",
    source: SOURCE_KEYS.includes(source) ? source : "",
    interest: INTEREST_KEYS.includes(interest) ? interest : "",
    owner: /^[0-9a-f-]{36}$|^none$|^me$/.test(get("owner")) ? get("owner") : "",
    days: [1, 7, 30, 90, 365].includes(days) ? days : 0,
    page: Math.max(1, Math.min(500, Number(get("page")) || 1)),
  };
}

/**
 * Apply filters (and the sales-staff "own leads only" rule) to a crm_leads
 * query. Shared by the Leads screen and the Excel download so both always
 * show the same rows.
 */
export function applyLeadFilters(query, f, ctx) {
  let q = query;
  if (!ctx.can("view_all_leads")) q = q.or(`owner_id.eq.${ctx.user.id},owner_id.is.null`);
  if (f.stage) q = q.eq("stage", f.stage);
  if (f.source) q = q.eq("source", f.source);
  if (f.interest) q = q.eq("interest", f.interest);
  if (f.owner === "none") q = q.is("owner_id", null);
  else if (f.owner === "me") q = q.eq("owner_id", ctx.user.id);
  else if (f.owner) q = q.eq("owner_id", f.owner);
  if (f.days) q = q.gte("created_at", new Date(Date.now() - f.days * 86400000).toISOString());
  if (f.q) {
    const digits = f.q.replace(/\D/g, "");
    const phone = digits.length >= 10 ? normalizePhone(digits) : null;
    if (phone) q = q.eq("phone", phone);
    else if (digits.length >= 4) q = q.like("phone", `%${digits}%`);
    else q = q.ilike("name", `%${f.q.replace(/[%_,()]/g, " ").trim()}%`);
  }
  return q;
}
