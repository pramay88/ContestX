import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  Radio,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { PlatformMarquee } from "@/components/PlatformMarquee";
import { getPlatformOptions } from "@/lib/platforms";
import { HomeStats } from "@/features/contests/components/HomeStats";
import { HomeStatsSkeleton } from "@/features/contests/components/HomeStatsSkeleton";

const PLATFORM_COUNT = getPlatformOptions("contest").length;

function LivePicturePanel() {
  return (
    <div className="cx-live-picture-panel">
      <div className="cx-live-picture-heading">
        <div>
          <span className="cx-mono cx-live-picture-index">02 — THE LIVE PICTURE</span>
          <h2>The schedule.<br /><span>At a glance.</span></h2>
        </div>
        <span className="cx-live-picture-indicator cx-mono">
          <span aria-hidden="true" />
          LIVE
        </span>
      </div>
      <p className="cx-live-picture-description">
        Upcoming contests and activity, in one quick view.
      </p>
      <div className="cx-live-picture-stats">
        <Suspense fallback={<HomeStatsSkeleton />}>
          <HomeStats />
        </Suspense>
      </div>
      <div className="cx-live-picture-footer">
        <span className="cx-mono">CONTESTX / LIVE INDEX</span>
        <span className="cx-mono">CX / 002</span>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="cx-home">
      <div className="cx-shell">
        <section className="cx-hero" aria-labelledby="home-title">
          <div className="cx-hero-copy">
            <div className="cx-eyebrow">
              <span className="cx-eyebrow-mark"><Radio size={13} /></span>
              <span>THE COMPETITIVE PROGRAMMING INDEX</span>
              <span className="cx-eyebrow-rule" />
              <span className="cx-mono">{PLATFORM_COUNT} PLATFORMS</span>
            </div>

            <h1 id="home-title">
              Your next<br />
              contest is<br />
              <span className="cx-title-accent">closer than</span><br />
              you think<span className="cx-title-period">.</span>
            </h1>

            <p className="cx-hero-description">
              Every round. Every platform. One clear schedule. Spend less time
              hunting for contests and more time preparing for the ones that count.
            </p>

            <div className="cx-hero-actions">
              <Link href="/contests" className="cx-button-primary">
                Explore contests <ArrowRight size={17} />
              </Link>
              <Link href="/about" className="cx-button-quiet">
                About ContestX <ArrowDownRight size={16} />
              </Link>
            </div>

            <div className="cx-hero-meta">
              <span><span className="cx-meta-dot" /> A clearer view of what&apos;s next</span>
              <span className="cx-mono">DESIGNED FOR DOERS</span>
            </div>
          </div>

          <div className="cx-hero-visual">
            <LivePicturePanel />
          </div>

          <div className="cx-hero-side-label cx-mono" aria-hidden="true">
            DISCOVER / TRACK / COMPETE
          </div>
        </section>

        <section className="cx-platform-section" aria-labelledby="platform-heading">
          <div className="cx-section-rail">
            <span className="cx-mono">PLATFORM COVERAGE</span>
            <h2 id="platform-heading">
              The platforms you use.<br />
              <span>Finally in sync.</span>
            </h2>
            <p>One place to scan the competitive programming landscape.</p>
          </div>
          <div className="cx-platform-content">
            <PlatformMarquee />
            <div className="cx-platform-note">
              <span className="cx-mono">COVERAGE</span>
              <span>{PLATFORM_COUNT} contest platforms and counting</span>
            </div>
          </div>
        </section>


        <section className="cx-final-cta">
          <div className="cx-cta-orbit" aria-hidden="true" />
          <div className="cx-cta-content">
            <span className="cx-mono">YOUR NEXT ROUND STARTS HERE</span>
            <h2>Make every<br />contest count<span>.</span></h2>
            <p>Get a clearer view of what&apos;s ahead. Your next challenge is out there.</p>
          </div>
          <Link href="/contests" className="cx-button-light">
            View contest schedule <ArrowRight size={17} />
          </Link>
          <span className="cx-cta-index cx-mono">CX / 001</span>
        </section>
      </div>

      <div className="cx-footer-wrap">
        <div className="cx-shell"><SiteFooter /></div>
      </div>
    </main>
  );
}
