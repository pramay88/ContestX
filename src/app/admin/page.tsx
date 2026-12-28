import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Inbox, ShieldCheck, Users } from "lucide-react";
import { getCurrentSession } from "@/lib/firebase/session";
import { getContactSubmissionStats } from "@/lib/contact";
import { ContactInbox } from "@/app/admin/ContactInbox";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentSession();
  if (!user) redirect("/login?next=%2Fadmin");
  if (!user.isAdmin) redirect("/contests");

  const stats = await getContactSubmissionStats();

  return (
    <section className="cx-account-page cx-admin-page mx-auto w-full max-w-6xl px-5 py-8 md:px-8">
      <Link href="/contests" className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-(--text-muted) hover:text-(--text-primary)"><ArrowLeft size={15} /> Back to ContestX</Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-(--accent)">ContestX / Administration</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Admin dashboard</h1><p className="mt-2 text-sm text-(--text-muted)">Private operational overview and recent user messages.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-(--border) px-3 py-2 text-xs font-semibold"><ShieldCheck size={15} /> Admin access verified</span>
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-(--border) p-5" style={{ background: "var(--bg-card)" }}><div className="flex items-center gap-2 text-sm text-(--text-muted)"><Inbox size={17} /> Total contact submissions</div><p className="mt-3 text-3xl font-bold tabular-nums">{stats.total.toLocaleString()}</p></article>
        <article className="rounded-2xl border border-(--border) p-5" style={{ background: "var(--bg-card)" }}><div className="flex items-center gap-2 text-sm text-(--text-muted)"><Users size={17} /> Recent messages shown</div><p className="mt-3 text-3xl font-bold tabular-nums">{stats.recent.length}</p></article>
      </div>
      <div className="overflow-hidden rounded-2xl border border-(--border)" style={{ background: "var(--bg-card)" }}>
        <div className="border-b border-(--border) px-5 py-4"><h2 className="font-semibold">Recent contact submissions</h2><p className="mt-1 text-xs text-(--text-muted)">Latest five submissions from the existing Redis-backed contact store.</p></div>
<ContactInbox submissions={stats.recent} />
      </div>
      <p className="mt-5 text-xs leading-5 text-(--text-muted)">Contact status changes are stored separately from the existing submission records. Account administration and product analytics are not yet connected to this dashboard.</p>
    </section>
  );
}
