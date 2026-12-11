import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_EMAIL } from "@/lib/admin/constants";
import { ADMIN_SESSION_COOKIE, readAdminSession } from "@/lib/admin/session";
const ROLE_RANK = { admin: 3, front_desk: 2, read_only: 1 };

export const getSignedInUser = cache(async () => {
  // getClaims, not getUser. getUser is a network round trip to Supabase Auth on
  // every call, and the panel was paying it two or three times per click (proxy,
  // layout, CRM context). getClaims verifies the token's signature and expiry
  // locally when the project signs with asymmetric JWT keys, and falls back to
  // the same getUser call when it still uses the legacy shared secret, so it is
  // never weaker than before. Only id and email are used anywhere in the panel.
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: claims.email ?? null };
});

/**
 * Resolves the signed-in user and whether they are authorised for the admin
 * panel, in one place.
 *
 * Authorisation used to be spelled out three different ways: the (authed)
 * layout accepted ANY authenticated Supabase user, assertAdmin() additionally
 * required an active user_profiles row or an exact ADMIN_EMAIL match, and the
 * invoice print page required the ADMIN_EMAIL match alone. A signed-in account
 * without a profile row therefore passed the layout and saw the whole panel,
 * while every route behind it answered 401 — which is exactly how invoice PDF,
 * Generate Invoice and Print Voucher came to fail together while the UI around
 * them looked fine.
 *
 * Returning the reason (rather than just null) lets the layout say which
 * account is signed in and why it was refused, instead of bouncing to a login
 * page that will succeed and then fail the same way.
 *
 * Cached per request (React cache), so the layout, the CRM context and the page
 * share one lookup instead of each repeating the auth check and profile query.
 */
export const resolveAdminUser = cache(async () => {
  const user = await getSignedInUser();
  if (!user) return { user: null, profile: null, authorized: false, reason: "signed_out" };

  // A live Supabase session is necessary but no longer sufficient. The admin
  // marker is written only by the OTP step and carries its own 24-hour expiry,
  // so a session obtained any other way — a recovery link, a leftover magic
  // link cookie, a Supabase session that outlived its admin window — gets no
  // further than here. The proxy slides the expiry forward on each request, so
  // this only bites a login that has actually gone quiet for a day.
  const marker = await readAdminSession((await cookies()).get(ADMIN_SESSION_COOKIE)?.value);
  if (!marker) {
    return { user, profile: null, authorized: false, reason: "session_expired" };
  }
  // Guards against a marker outliving a switch of account in the same browser.
  if (user.email && marker.email !== user.email.toLowerCase()) {
    return { user, profile: null, authorized: false, reason: "session_expired" };
  }

  const db = createAdminClient();
  const { data: profile } = await db
    .from("user_profiles")
    .select("role, is_active")
    .eq("user_id", user.id)
    .single();

  if (profile?.is_active) {
    return { user, profile, authorized: true, reason: null };
  }
  if (profile && !profile.is_active) {
    return { user, profile, authorized: false, reason: "deactivated" };
  }
  // Bootstrap path: the primary admin address works before anyone has been
  // provisioned, so a fresh install is not locked out of its own panel.
  if (user.email === ADMIN_EMAIL) {
    return { user, profile: null, authorized: true, reason: null };
  }
  return { user, profile: null, authorized: false, reason: "not_provisioned" };
});

/** The signed-in user when they may use the admin panel, otherwise null. */
export async function assertAdmin() {
  const { user, authorized } = await resolveAdminUser();
  return authorized ? user : null;
}

export async function assertRole(minRole) {
  const { user, profile, authorized } = await resolveAdminUser();
  if (!user || !authorized) return null;
  // The ADMIN_EMAIL bootstrap has no profile row; treat it as full admin so it
  // is not silently denied by a role gate it can never satisfy.
  const role = profile?.role ?? "admin";
  if ((ROLE_RANK[role] ?? 0) < ROLE_RANK[minRole]) return null;
  return { user, role };
}

export function can(role, action) {
    const perms = {
        manage_settings: ["admin"],
        manage_staff: ["admin"],
        cancel_booking: ["admin"],
        create_booking: ["admin", "front_desk"],
        edit_booking: ["admin", "front_desk"],
        view_booking: ["admin", "front_desk", "read_only"],
        view_audit_log: ["admin"],
        send_email: ["admin", "front_desk"],
    };
    return (perms[action] ?? []).includes(role);
}
