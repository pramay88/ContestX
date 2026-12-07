import Link from "next/link";
import { ArrowLeft, ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { AuthForm } from "@/components/auth/AuthForm";
import { getCurrentSession } from "@/lib/firebase/session";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) redirect("/contests");
  return (
    <main className="cx-page-shell">
      <div className="cx-page-wrap">
        <header className="cx-page-topbar">
          <Link href="/" className="cx-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to ContestX
          </Link>
          <span className="cx-eyebrow">CONTESTX / ACCOUNT</span>
        </header>

        <section className="cx-auth-layout" aria-labelledby="login-title">
          <div className="cx-auth-copy">
            <span className="cx-kicker"><Sparkles size={14} /> YOUR CONTEST WORKSPACE</span>
            <h1 id="login-title">Your next<br /><span>contest starts here.</span></h1>
            <p>Sign in to keep your competitive programming journey organised in one place.</p>
            <div className="cx-auth-note">
              <span className="cx-auth-note-icon"><LockKeyhole size={17} /></span>
              <span><strong>Your space, your progress.</strong><br />A focused home for the contests you follow.</span>
            </div>
          </div>

          <div className="cx-auth-card">
            <div className="cx-auth-card-top">
              <span className="cx-card-index">01 / ACCOUNT</span>
              <span className="cx-status-dot" aria-hidden="true" />
            </div>
            <h2>Welcome.</h2>
            <p className="cx-auth-card-description">Create an account or continue where you left off.</p>
            <AuthForm />
            <Link href="/contests" className="cx-text-link">
              Explore contests without signing in <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <SiteFooter />
      </div>
    </main>
  );
}
