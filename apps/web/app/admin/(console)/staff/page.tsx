import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminDisableForm, AdminInviteForm } from "@/components/admin/review-form";
import { disableStaff, inviteStaff } from "@/lib/admin/actions";
import { requireStaffSession } from "@/lib/admin/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Staff accounts" };

export default function AdminStaffPage() {
  return <AdminPage><AdminStaffSession /></AdminPage>;
}

async function AdminStaffSession() {
  const staff = await requireStaffSession("/admin/staff");
  const supabase = await createSupabaseServerClient();
  const result = supabase
    ? await supabase.from("staff_accounts").select("user_id, email, display_name, role, status, invited_at, activated_at").order("invited_at", { ascending: true })
    : { data: null, error: { message: "unavailable" } };
  if (result.error) return <p role="alert" className="border border-line p-5 text-sm">Staff accounts could not be loaded.</p>;
  const rows = result.data ?? [];

  return (
    <main>
      <p className="text-sm tracking-[0.14em] text-gold-deep">Access</p>
      <h1 className="mt-3 text-4xl text-navy">Staff accounts</h1>
      <p className="mt-4 max-w-2xl leading-relaxed">Administrators create staff accounts in the database and send an invitation. The invited person sets their own password. There is no public staff registration.</p>
      <AdminInviteForm action={inviteStaff} />
      <ul className="mt-10 space-y-4">
        {rows.map((row) => (
          <li key={row.user_id} className="border border-line bg-white p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-gold-deep">{row.role.replaceAll("_", " ")} · {row.status}</p>
            <h2 className="mt-2 text-xl text-navy">{row.display_name || row.email}</h2>
            <p className="mt-1 text-sm text-slate">{row.email}</p>
            {row.user_id !== staff.user_id && row.status !== "disabled" ? <AdminDisableForm action={disableStaff} userId={row.user_id} /> : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
