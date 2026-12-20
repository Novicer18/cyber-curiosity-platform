/**
 * OPTIONAL helper: creates (or promotes) the single administrator account.
 *
 * Requires SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in the
 * shell environment or .env.local. This key bypasses RLS: it is used ONLY by
 * this CLI script, is never prefixed with NEXT_PUBLIC_, and is never imported
 * by the application. Remove it from .env.local after use.
 *
 * Alternative without any secret key: see supabase/admin/promote-admin.sql.
 *
 *   npm run create-admin
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { ask, askHidden } from "./prompt";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) {
    console.error("Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (server-only).");
    process.exit(1);
  }
  const email = (process.env.ADMIN_EMAIL ?? (await ask("Admin email: "))).toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Admin password (min 12 chars): "));
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");

  const sb = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: existingAdmin } = await sb.from("profiles").select("email").eq("role", "admin").maybeSingle();
  if (existingAdmin && existingAdmin.email.toLowerCase() !== email) {
    throw new Error(`An administrator already exists (${existingAdmin.email}). Only one admin is allowed.`);
  }

  let userId: string;
  const { data: created, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (!/already|registered|exists/i.test(error.message)) throw error;
    const { data: profile } = await sb.from("profiles").select("id").eq("email", email).maybeSingle();
    if (!profile) throw new Error("User exists but no profile row was found.");
    userId = profile.id;
    const { error: pwError } = await sb.auth.admin.updateUserById(userId, { password });
    if (pwError) throw pwError;
    console.log("User already existed — password updated.");
  } else {
    userId = created.user.id;
    console.log("User created.");
  }

  const { error: roleError } = await sb.from("profiles").update({ role: "admin", display_name: "Administrator" }).eq("id", userId);
  if (roleError) throw roleError;
  console.log(`✔ ${email} is now the administrator. Log in at /login.`);
}

main().catch((e) => {
  console.error(`✘ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
