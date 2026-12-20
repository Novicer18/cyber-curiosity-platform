import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Public pages use a cookie-less anonymous client and need no session work.
  matcher: ["/admin/:path*", "/login"],
};
