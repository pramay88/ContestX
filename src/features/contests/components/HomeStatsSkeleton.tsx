export function HomeStatsSkeleton() {
    return (
        <section
            aria-label="Loading contest statistics"
            aria-busy="true"
            className="grid grid-cols-1 divide-y divide-(--border) overflow-hidden rounded-3xl border border-(--border) bg-(--bg-card) sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
            {['Today', 'Feed', 'Coverage'].map((label) => (
                <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 text-left sm:flex sm:flex-col sm:items-center sm:gap-3 sm:px-6 sm:py-8 sm:text-center">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-(--text-muted)">
                        {label}
                    </span>
                    <span className="col-start-2 row-span-2 row-start-1 h-8 w-10 animate-pulse rounded-md bg-(--bg-card-hover) sm:h-10 sm:w-12" />
                    <span className="h-3 w-36 max-w-full animate-pulse rounded bg-(--bg-card-hover) sm:h-4" />
                </div>
            ))}
        </section>
    );
}
