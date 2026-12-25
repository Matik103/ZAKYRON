import Image from "next/image";
import Link from "next/link";
import { adminSignOut } from "@/lib/admin/actions";
import { adminLinksFor, type StaffRole } from "@/lib/admin/nav";

export function AdminShell({
  role,
  email,
  children,
}: {
  role: StaffRole;
  email: string;
  children: React.ReactNode;
}) {
  const links = adminLinksFor(role);
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory lg:flex-row">
      <aside className="border-b border-line bg-navy text-ivory lg:w-64 lg:border-b-0 lg:border-r lg:border-navy">
        <div className="flex items-center gap-3 px-5 py-5">
          <Image src="/emblem.png" alt="" width={36} height={36} className="h-9 w-9 rounded-full object-contain" />
          <div>
            <p className="font-heading tracking-[0.14em]">ZAKYRON</p>
            <p className="text-xs text-gold">Staff review</p>
          </div>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="whitespace-nowrap px-3 py-2 text-sm text-ivory/90 hover:bg-white/10">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-white/10 px-5 py-4 lg:block">
          <p className="truncate text-xs text-ivory/70">{email}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-gold">{role.replaceAll("_", " ")}</p>
          <form action={adminSignOut} className="mt-4">
            <button type="submit" className="text-sm text-ivory underline decoration-gold underline-offset-4">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 lg:hidden">
          <p className="truncate text-xs text-slate">{email}</p>
          <form action={adminSignOut}>
            <button type="submit" className="text-sm text-navy underline decoration-gold underline-offset-4">Sign out</button>
          </form>
        </div>
        <div className="flex-1 px-5 py-8 sm:px-8">{children}</div>
      </div>
    </div>
  );
}
