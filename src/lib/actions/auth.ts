"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { loginLimiter, createRateLimiter } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation/taxonomy";
import type { ActionState } from "./types";

const ipLimiter = createRateLimiter({ limit: 20, windowMs: 15 * 60 * 1000 });
const GENERIC_ERROR = "Invalid email or password.";

/** Only allow redirects to admin paths on this site (prevents open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return /^\/admin(\/[\w\-/?=&%.]*)?$/.test(next) && !next.startsWith("//") ? next : "/admin";
}

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: GENERIC_ERROR };

  const email = parsed.data.email.toLowerCase();
  const ip = await clientIp();
  const key = `${ip}:${email}`;
  const perAccount = loginLimiter.check(key);
  const perIp = ipLimiter.check(ip);
  if (!perAccount.allowed || !perIp.allowed) {
    const minutes = Math.ceil(Math.max(perAccount.retryAfterMs, perIp.retryAfterMs) / 60000);
    return { error: `Too many login attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
  if (error || !data.user) return { error: GENERIC_ERROR };

  // Only the administrator may hold a session in this application.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: GENERIC_ERROR };
  }

  loginLimiter.reset(key);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/login");
}
