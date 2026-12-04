import Link from "next/link";
import { ArrowLeft, ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

export default function LoginPage() {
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
                            <span className="cx-card-index">01 / SIGN IN</span>
                            <span className="cx-status-dot" aria-hidden="true" />
                        </div>
                        <h2>Welcome back.</h2>
                        <p className="cx-auth-card-description">Continue to your ContestX account.</p>
                        <div className="cx-auth-placeholder">
                            <LockKeyhole size={19} />
                            <p>Authentication interface goes here.</p>
                            <span>Connect this panel to your existing sign-in provider or auth action.</span>
                        </div>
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
