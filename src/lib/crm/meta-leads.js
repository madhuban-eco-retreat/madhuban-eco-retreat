import "server-only";
import { GRAPH_VERSION } from "./whatsapp";

/**
 * Fetch one Meta lead-form submission by its leadgen id.
 *
 * Environment:
 *   META_PAGE_ACCESS_TOKEN  Page (or System User) token with leads_retrieval,
 *                           pages_manage_metadata and pages_show_list
 */
export function metaLeadsConfigured() {
  return Boolean(process.env.META_PAGE_ACCESS_TOKEN);
}

export async function fetchMetaLead(leadgenId) {
  const fields = "id,created_time,field_data,campaign_name,ad_name,adset_name,form_id,platform";
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(leadgenId)}?fields=${fields}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.META_PAGE_ACCESS_TOKEN}` } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Meta API error ${res.status}`);
  if (json.form_id) {
    const formRes = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${json.form_id}?fields=name`, {
      headers: { Authorization: `Bearer ${process.env.META_PAGE_ACCESS_TOKEN}` },
    });
    const form = await formRes.json().catch(() => ({}));
    if (formRes.ok && form?.name) json.form_name = form.name;
  }
  return json;
}
