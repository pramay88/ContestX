import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Compass, Layers3 } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

const principles = [
    {
        number: "01",
        icon: Compass,
        title: "One place to discover",
        description: "Bring contests from multiple competitive programming platforms into one clear view.",
    },
    {
        number: "02",
        icon: CalendarDays,
        title: "A better way to plan",
        description: "See what is coming up, find the contests that fit your schedule, and plan ahead.",
    },
    {
        number: "03",
        icon: Layers3,
        title: "Built around the workflow",
        description: "Keep contest discovery and planning simple, focused, and easy to return to.",
    },
];

export default function AboutPage() {
    return (
        <main className="cx-page-shell">
            <div className="cx-page-wrap">
                <header className="cx-page-topbar">
                    <Link href="/" className="cx-back-link">
                        <ArrowRight size={15} aria-hidden="true" />
                        ContestX home
                    </Link>
                    <span className="cx-eyebrow">CONTESTX / ABOUT</span>
                </header>

                <section className="cx-about-hero" aria-labelledby="about-title">
                    <div className="cx-about-hero-meta">
                        <span className="cx-kicker">THE STORY SO FAR</span>
                        <span className="cx-card-index">INDEPENDENT PROJECT / BUILT FOR THE COMMUNITY</span>
                    </div>
                    <h1 id="about-title">Less time searching.<br /><span>More time solving.</span></h1>
                    <div className="cx-about-intro">
                        <p>ContestX started as a simple idea: bring competitive programming contests from across the internet into one place.</p>
                        <p>What began as a personal project grew into a tool for anyone who wants a clearer view of upcoming contests and a simpler way to plan their participation.</p>
                    </div>
                    <div className="cx-about-stamp" aria-hidden="true">
                        <span>DISCOVER</span>
                        <span>PLAN</span>
                        <span>COMPETE<span className="cx-stamp-dot">.</span></span>
                    </div>
                </section>

                <section className="cx-principles-section" aria-labelledby="principles-title">
                    <div className="cx-section-heading">
                        <div className="cx-section-label"><span>01</span><span>WHAT WE’RE BUILDING</span></div>
                        <h2 id="principles-title">A small tool with<br />a clear purpose.</h2>
                    </div>
                    <div className="cx-principles-grid">
                        {principles.map(({ number, icon: Icon, title, description }) => (
                            <article className="cx-principle-card" key={number}>
                                <div className="cx-principle-top">
                                    <span>{number}</span>
                                    <Icon size={19} aria-hidden="true" />
                                </div>
                                <h3>{title}</h3>
                                <p>{description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="cx-about-cta">
                    <div>
                        <span className="cx-kicker">HAVE AN IDEA?</span>
                        <h2>Help make the<br />next iteration better.</h2>
                    </div>
                    <Link href="/contact" className="cx-primary-link">Get in touch <ArrowUpRight size={17} /></Link>
                </section>

                <SiteFooter />
            </div>
        </main>
    );
}
