import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { getAdmin } from "@/lib/auth/require-admin";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Administrator login",
  robots: { index: false, follow: false },
};

export default async function LoginPage(props: PageProps<"/login">) {
  if (await getAdmin()) redirect("/admin");
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/admin";

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <h1 className="text-xl font-semibold text-fg">Administrator login</h1>
          <p className="mt-1 text-sm text-muted">This area is restricted to the site owner.</p>
          <LoginForm next={next} />
        </div>
      </div>
    </main>
  );
}
