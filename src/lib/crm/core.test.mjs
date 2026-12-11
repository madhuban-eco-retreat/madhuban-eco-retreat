// @ts-check
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizePhone, formatPhone, maskPhone, resolveCrmRole, crmCan, crmNav, pickAssignee,
  parseCsv, toCsv, mapHeaders, rowToLead, mapStatus, parseLooseDate, metaLeadToLead,
  googleLeadToLead, followUpAt, guessInterest,
} from "./core.mjs";

test("phone numbers from every source match the same lead", () => {
  for (const raw of ["9827041210", "+91 98270 41210", "p:+919827041210", "09827041210", "0091-98270-41210", "919827041210"]) {
    assert.equal(normalizePhone(raw), "919827041210", raw);
  }
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("1234567890"), null, "10 digits that are not an Indian mobile");
  assert.equal(normalizePhone(""), null);
  assert.equal(normalizePhone(null), null);
  assert.equal(normalizePhone("+1 415 555 0100"), "14155550100");
  assert.equal(formatPhone("919827041210"), "+91 98270 41210");
  assert.equal(maskPhone("919827041210"), "+91 98xxx xx210");
});

test("CRM role comes from the CRM team list, else the panel role", () => {
  assert.equal(resolveCrmRole({ panelRole: "admin", member: null }), "owner");
  assert.equal(resolveCrmRole({ panelRole: "front_desk", member: null }), "front_desk");
  assert.equal(resolveCrmRole({ panelRole: "read_only", member: null }), null);
  assert.equal(resolveCrmRole({ panelRole: "read_only", member: { crm_role: "sales", is_active: true } }), "sales");
  assert.equal(resolveCrmRole({ panelRole: "admin", member: { crm_role: "sales", is_active: false } }), null);
});

test("only the owner downloads leads, unless the manager is allowed", () => {
  assert.ok(crmCan("owner", "export_leads"));
  assert.ok(!crmCan("manager", "export_leads"));
  assert.ok(crmCan("manager", "export_leads", { managerCanExport: true }));
  assert.ok(!crmCan("sales", "export_leads", { managerCanExport: true }));
  assert.ok(!crmCan("marketing", "see_full_phone"));
  assert.ok(!crmCan("sales", "view_all_leads"));
  assert.ok(!crmCan(null, "view_leads"));
});

test("each role sees its own menu", () => {
  const keys = (r) => crmNav(r).map((i) => i.key);
  assert.deepEqual(keys("sales"), ["today", "leads", "inbox", "calls"]);
  assert.deepEqual(keys("marketing"), ["leads", "campaigns", "reports"]);
  assert.ok(keys("owner").includes("settings"));
  assert.ok(!keys("manager").includes("settings"));
});

test("new leads go to whoever was assigned longest ago", () => {
  const m = (id, at, extra = {}) => ({ user_id: id, receives_leads: true, is_active: true, lead_interests: [], last_assigned_at: at, ...extra });
  const team = [m("a", "2026-12-10T10:00:00Z"), m("b", null), m("c", "2026-12-09T10:00:00Z")];
  assert.equal(pickAssignee(team, "round_robin", "resort"), "b");
  assert.equal(pickAssignee(team, "none", "resort"), null);
  const byInterest = [m("a", null, { lead_interests: ["hiking"] }), m("b", "2026-12-01T00:00:00Z", { lead_interests: ["resort"] })];
  assert.equal(pickAssignee(byInterest, "by_interest", "resort"), "b");
  assert.equal(pickAssignee([m("x", null, { receives_leads: false })], "round_robin", "resort"), null);
});

test("CSV survives quotes, commas, newlines and semicolons", () => {
  const rows = parseCsv('﻿Name,Phone,Remark\r\n"Jain, Kavita",9425066019,"said ""call later""\nafter 4"\r\n\r\nRohit,9827041210,\n');
  assert.deepEqual(rows, [["Name", "Phone", "Remark"], ["Jain, Kavita", "9425066019", 'said "call later"\nafter 4'], ["Rohit", "9827041210", ""]]);
  assert.deepEqual(parseCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  const out = toCsv(["Name", "Note"], [["=HYPERLINK(1)", 'a "b", c']]);
  assert.ok(out.startsWith("﻿"));
  assert.ok(out.includes(`'=HYPERLINK(1)`));
  assert.ok(out.includes('"a ""b"", c"'));
});

test("rows from the Meta lead sheet's campaign tabs import with the team's columns", () => {
  const headers = ["Date", "Name", "Phone", "City", "Campaign", "Package / Interest", "Date planned", "People", "Advance OK?", "Called by", "First call time", "Status", "Remark", "Follow up 1", "Follow up 2", "Lost reason", "Lead ID"];
  const map = mapHeaders(headers);
  const row = ["05/12/2026 14:30", "Amit Khare", "+919753011842", "Bhopal", "Day Outing", "Corporate", "Any Saturday", "25", "Yes", "Priya", "05/12 15:00", "Talked", "Wants bus pickup", "Call Monday", "", "", "l:1234"];
  const r = rowToLead(row, map, { tabName: "Day Outing" });
  assert.ok(r);
  assert.equal(r.lead.phone, "919753011842");
  assert.equal(r.lead.interest, "day_outing");
  assert.equal(r.lead.stage, "contacted");
  assert.equal(r.lead.source, "meta");
  assert.deepEqual(r.lead.external_ids, { meta_lead_id: "l:1234" });
  assert.equal(r.calledBy, "Priya");
  assert.equal(r.createdAt, "2026-12-05T09:00:00.000Z");
  assert.deepEqual(r.notes, ["First call: 05/12 15:00", "Remark: Wants bus pickup", "Follow up: Call Monday"]);
  assert.equal(rowToLead(["x", "No phone", ""], map), null);
});

test("sheet statuses map onto CRM stages", () => {
  assert.equal(mapStatus("Advance paid"), "booked");
  assert.equal(mapStatus("Lost"), "lost");
  assert.equal(mapStatus("RNR"), "not_answering");
  assert.equal(mapStatus(""), "new");
  assert.equal(mapStatus("something odd"), "new");
});

test("dates as typed in India", () => {
  assert.equal(parseLooseDate("1/12/2026"), "2026-11-30T18:30:00.000Z");
  assert.equal(parseLooseDate("01-12-26 7:05 pm"), "2026-12-01T13:35:00.000Z");
  assert.equal(parseLooseDate("2026-12-01T10:00:00Z"), "2026-12-01T10:00:00.000Z");
  assert.equal(parseLooseDate("not a date"), null);
});

test("Meta and Google Ads leads become one shape", () => {
  const meta = metaLeadToLead({
    id: "987", created_time: "2026-12-10T05:00:00+0000", form_name: "Hiking Higher Intent Dec26",
    field_data: [{ name: "full_name", values: ["Pooja Rathore"] }, { name: "phone_number", values: ["+917000091834"] }, { name: "how_many_people?", values: ["4"] }],
  });
  assert.equal(meta.phone, "917000091834");
  assert.equal(meta.interest, "hiking");
  assert.deepEqual(meta.form_answers[0], { q: "How many people", a: "4" });
  const g = googleLeadToLead({ lead_id: "g1", gcl_id: "abc", user_column_data: [{ column_id: "FULL_NAME", string_value: "Nikhil Patel" }, { column_id: "PHONE_NUMBER", string_value: "+919893055120" }, { column_name: "Which stay?", string_value: "Resort weekend" }] });
  assert.equal(g.phone, "919893055120");
  assert.equal(g.interest, "resort");
  assert.equal(g.external_ids.google_lead_id, "g1");
});

test("follow-up presets land at 11 AM IST", () => {
  const now = new Date("2026-12-11T04:00:00Z"); // 9:30 AM IST
  assert.equal(followUpAt("tomorrow_11", now), "2026-12-12T05:30:00.000Z");
  assert.equal(followUpAt("in_2_hours", now), "2026-12-11T06:00:00.000Z");
  assert.equal(followUpAt("none", now), null);
  assert.equal(guessInterest("Resort · Winter stays"), "resort");
});
