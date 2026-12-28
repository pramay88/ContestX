
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, UserRound } from "lucide-react";
import { getCurrentSession } from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentSession();

  if (!user) redirect("/login?next=%2Fprofile");

  return (
    <section className="cx-account-page cx-profile-page mx-auto w-full max-w-3xl px-5 py-8 md:px-8">
      <Link
        href="/contests"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-(--text-muted) hover:text-(--text-primary)"
      >
        <ArrowLeft size={15} />
        Back to contests
      </Link>

      <div
        className="rounded-3xl border border-(--border) p-6 shadow-sm sm:p-9"
        style={{ background: "var(--bg-card)" }}
      >
        <div className="mb-8 flex items-center gap-4">
          {user.picture ? (
            // Firebase profile photo is supplied by the verified identity provider.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.picture}
              alt="Profile"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-full bg-(--bg-page)">
              <UserRound size={28} />
            </span>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-(--text-muted)">
              ContestX account
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              {user.name || "Your profile"}
            </h1>
          </div>
        </div>

        <dl className="grid gap-5 sm:grid-cols-2">

          {user.name && <div className="rounded-2xl bg-(--bg-page) p-4 sm:col-span-2">
            <dt className="text-xs text-(--text-muted)">
              Name
            </dt>
            <dd className="mt-1 break-all font-semibold">
              {user.name || "Not available"}
            </dd>
          </div>}

          <div className="rounded-2xl bg-(--bg-page) p-4 sm:col-span-2">
            <dt className="text-xs text-(--text-muted)">
              Email address
            </dt>
            <dd className="mt-1 break-all font-semibold">
              {user.email || "Not available"}
            </dd>
          </div>

          <div className="rounded-2xl bg-(--bg-page) p-4 sm:col-span-2">
            <dt className="text-xs text-(--text-muted)">
              Email verification
            </dt>
            <dd className="mt-1 flex items-center gap-2 font-semibold">
              {user.emailVerified ? (
                <>
                  <BadgeCheck size={17} className="text-emerald-600" />
                  Verified
                </>
              ) : (
                "Not verified"
              )}
            </dd>
          </div>
        </dl>

        {!user.emailVerified && (
          <p className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
            Your email address is not verified. Sign out and sign in again
            after verifying it to establish a session.
          </p>
        )}

        <p className="mt-7 text-sm leading-6 text-(--text-muted)">
          Your ContestX account gives you access to authenticated features
          and personalized functionality across the platform.
        </p>
      </div>
    </section>
  );
}
