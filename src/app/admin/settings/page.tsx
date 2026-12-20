import { AdminPageHeader } from "@/components/admin/page-header";
import { PasswordForm, SettingsForm } from "@/components/admin/settings-forms";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, user } = await requireAdminPage();
  const { data: settings } = await supabase.from("site_settings").select("*").eq("id", 1).single();
  return (
    <>
      <AdminPageHeader title="Settings" description="Site profile, About page content and account security." />
      <div className="grid gap-8 xl:grid-cols-[1fr_360px]">
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="mb-5 font-semibold text-fg">Site profile & About page</h2>
          {settings && <SettingsForm settings={settings} />}
        </section>
        <section className="h-fit rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="font-semibold text-fg">Account</h2>
          <p className="mb-5 mt-1 text-sm text-muted">Signed in as {user.email}</p>
          <PasswordForm />
        </section>
      </div>
    </>
  );
}
