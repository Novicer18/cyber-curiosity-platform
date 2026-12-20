import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

export class AuthorizationError extends Error {
  constructor(message = "Not authorized") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Verifies the session with Supabase Auth (getUser() contacts the auth
 * server, so revoked sessions are rejected) and checks the admin role in the
 * database. Returns null when the caller is not the administrator.
 */
export const getAdmin = cache(async () => {
  const supabase = await createSessionClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, display_name, role")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") return null;

  return { supabase, user, profile };
});

/** For admin pages/layouts: redirect non-admins to the login page. */
export async function requireAdminPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/login");
  return admin;
}

/** For server actions: throw if the caller is not the administrator. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new AuthorizationError();
  return admin;
}
