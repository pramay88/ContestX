export function HomeStatsSkeleton() {
    return (
        <section
            aria-label="Loading contest statistics"
            aria-busy="true"
            className="grid grid-cols-1 divide-y divide-(--border) overflow-hidden rounded-3xl border border-(--border) bg-(--bg-card) sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
            {['Today', 'Feed', 'Coverage'].map((label) => (
                <div key={label} className="flex flex-col items-center gap-3 px-6 py-8">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-(--text-muted)">
                        {label}
                    </span>
                    <span className="h-10 w-12 animate-pulse rounded-md bg-(--bg-card-hover)" />
                    <span className="h-4 w-36 max-w-full animate-pulse rounded bg-(--bg-card-hover)" />
                </div>
            ))}
        </section>
    );
}
