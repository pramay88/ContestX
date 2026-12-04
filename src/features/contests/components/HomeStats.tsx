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
        <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-(--text-muted)">
                {highlight && (
                    <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-(--accent) opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-(--accent)" />
                    </span>
                )}
                {label}
            </div>
            <div className="font-mono text-4xl font-semibold tabular-nums tracking-tight text-(--text-primary)">
                {value}
            </div>
            <div className="text-sm text-(--text-muted)">{description}</div>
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
