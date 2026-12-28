import { getPlatformOptions } from '@/lib/platforms';
import { getHomeStats } from '../services/home-stats.service';

function Stat({
    label,
    value,
    description,
    highlight = false,
}: {
    label: string;
    value: string | number;
    description: string;
    highlight?: boolean;
}) {
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0 px-4 py-3 text-left sm:flex sm:flex-col sm:items-center sm:gap-2 sm:px-6 sm:py-8 sm:text-center">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-(--text-muted)">
                {highlight && (
                    <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-(--accent) opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-(--accent)" />
                    </span>
                )}
                {label}
            </div>
            <div className="col-start-2 row-span-2 row-start-1 font-mono text-2xl font-semibold tabular-nums tracking-tight text-(--text-primary) sm:text-4xl">
                {value}
            </div>
            <div className="min-w-0 text-xs leading-snug text-(--text-muted) sm:text-sm">{description}</div>
        </div>
    );
}

export async function HomeStats() {
    const [stats] = await Promise.all([getHomeStats()]);
    const totalTracked = getPlatformOptions('contest').length;

    return (
        <section
            aria-label="Contest statistics"
            className="grid grid-cols-1 divide-y divide-(--border) overflow-hidden rounded-3xl border border-(--border) bg-(--bg-card) sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
            <Stat
                label="Today"
                value={stats?.todayCount ?? '—'}
                description="contests starting today"
                highlight
            />
            <Stat
                label="Feed"
                value={stats?.totalServed ?? '—'}
                description="contests in the current window"
            />
            <Stat
                label="Coverage"
                value={totalTracked}
                description="platforms tracked"
            />
        </section>
    );
}
