import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteFooter } from '@/components/SiteFooter';
import { PlatformMarquee } from '@/components/PlatformMarquee';
import { getPlatformOptions } from '@/lib/platforms';
import { HomeStats } from '@/features/contests/components/HomeStats';
import { HomeStatsSkeleton } from '@/features/contests/components/HomeStatsSkeleton';

export const dynamic = 'force-dynamic';

const PLATFORM_COUNT = getPlatformOptions('contest').length;

export default function Home() {
  return (
    <main className="bg-(--bg-page)">
      <div className="mx-auto flex max-w-[1300px] flex-col gap-16 px-4 py-14 md:px-6 lg:py-20">
        <section className="text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-lg border border-(--border) bg-(--bg-card) px-3 py-1.5 font-mono text-xs font-medium text-(--text-secondary)">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-(--accent) opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-(--accent)" />
            </span>
            live across {PLATFORM_COUNT} contest platforms
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-(--text-primary) md:text-6xl">
            Never miss a coding contest again.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-(--text-secondary) md:text-lg">
            Discover, track, and join coding contests from all major competitive programming platforms.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contests"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-(--accent) px-5 py-3 text-sm font-semibold text-white shadow-sm transition-transform hover:scale-[1.02]"
            >
              See upcoming contests <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-(--border) px-5 py-3 text-sm font-semibold text-(--text-primary) transition-colors hover:bg-(--bg-card-hover)"
            >
              How it works
            </Link>
          </div>
        </section>

        <PlatformMarquee />

        <Suspense fallback={<HomeStatsSkeleton />}>
          <HomeStats />
        </Suspense>

        <SiteFooter />
      </div>
    </main>
  );
}
