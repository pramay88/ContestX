'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LayoutGrid, List, Maximize2, Minimize2, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { PlatformFilter } from '@/components/PlatformFilter';
import type { DifficultyFilter } from './constants';
import { ContestsSidebar } from '@/components/ContestsSidebar';
import { ContestsCalendar } from '@/components/ContestsCalendar';
// import { ContestCard } from '@/components/ContestCard';
// import { SiteFooter } from '@/components/SiteFooter';
import { useContests } from './hooks/useContests';

type FilterType = 'all' | 'today' | 'week' | 'month';
type ViewMode = 'calendar' | 'list' | 'both';

const DESKTOP_BREAKPOINT = 1024; // matches Tailwind's `lg`

export default function ContestsPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [contestFilter, setContestFilter] = useState<FilterType>('all');
    const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
    const [mobileView, setMobileView] = useState<ViewMode>('both');
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);

    const {
        loading,
        isFetching,
        error,
        search,
        setSearch,
        selectedPlatforms,
        setSelectedPlatforms,
        upcomingContests,
        allCalendarEvents,
        refreshContests,
        refreshState,
    } = useContests(currentDate, difficultyFilter);

    const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
        const clicked = new Date(slotInfo.start); clicked.setHours(0, 0, 0, 0);
        setSelectedDate(prev => prev && prev.getTime() === clicked.getTime() ? null : clicked);
    };

    // 'both' is a desktop-only view — if the viewport shrinks below the lg
    // breakpoint while 'both' is active, fall back to a single-panel view so
    // mobile never renders the calendar and sidebar stacked together.

    useEffect(() => {
        const enforceMobileSingleView = () => {
            if (window.innerWidth < DESKTOP_BREAKPOINT && mobileView === 'both') {
                setMobileView('calendar');
            }
        };
        enforceMobileSingleView();
        window.addEventListener('resize', enforceMobileSingleView);
        return () => window.removeEventListener('resize', enforceMobileSingleView);
    }, [mobileView]);

    useEffect(() => {
        const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    useEffect(() => {
        if (!mobileFiltersOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMobileFiltersOpen(false);
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileFiltersOpen]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    };

    const showCalendar = mobileView !== 'list';
    const showSidebar = mobileView !== 'calendar';
    const isBoth = mobileView === 'both';

    return (
        <main ref={containerRef} className="cx-contests-page bg-(--bg-page)">
            <div className="cx-contests-wrap mx-auto flex max-w-[1300px] flex-col gap-5 px-4 py-5 md:px-6 lg:py-6">
                <section className="cx-contests-panel overflow-hidden rounded-3xl border" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                    <div className="cx-contests-toolbar relative flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 pr-16 md:pr-4" style={{ borderColor: 'var(--border)' }}>
                        <div className="gap-2 flex flex-wrap items-center">
                            <button
                                type="button"
                                onClick={() => setMobileView('calendar')}
                                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors"
                                style={{ background: mobileView === 'calendar' ? 'var(--bg-card)' : 'transparent', color: mobileView === 'calendar' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                                title="Calendar view"
                                aria-label="Calendar view"
                                aria-pressed={mobileView === 'calendar'}
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </button>

                            <button
                                type="button"
                                onClick={() => setMobileFiltersOpen(true)}
                                aria-expanded={mobileFiltersOpen}
                                aria-controls="mobile-contest-filters"
                                data-testid="mobile-contest-filters-trigger"
                                className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition-colors lg:hidden"
                                style={{
                                    borderColor: 'var(--border)',
                                    color: 'var(--text-secondary)',
                                    background: mobileFiltersOpen ? 'var(--accent-light)' : 'transparent',
                                }}
                            >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                Filters
                            </button>

                            <button
                                type="button"
                                onClick={() => setMobileView('list')}
                                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors"
                                style={{ background: mobileView === 'list' ? 'var(--bg-card)' : 'transparent', color: mobileView === 'list' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                                title="List view"
                                aria-label="List view"
                                aria-pressed={mobileView === 'list'}
                            >
                                <List className="h-4 w-4" />
                            </button>

                            {/* "Both" is desktop-only; hidden below the lg breakpoint */}
                            <button
                                type="button"
                                onClick={() => setMobileView('both')}
                                className="hidden items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-colors lg:inline-flex"
                                style={{ background: mobileView === 'both' ? 'var(--bg-card)' : 'transparent', color: mobileView === 'both' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                                title="Show both"
                            >
                                <LayoutGrid className="h-4 w-4" />
                                <List className="h-4 w-4" />
                            </button>

                            <div className="hidden lg:block">
                                <PlatformFilter
                                    selectedPlatforms={selectedPlatforms}
                                    onPlatformChange={setSelectedPlatforms}
                                    difficultyFilter={difficultyFilter}
                                    onDifficultyChange={setDifficultyFilter}
                                    isLoading={loading || isFetching}
                                />
                            </div>

                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors"
                                style={{ background: 'transparent', color: 'var(--text-muted)' }}
                                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                            >
                                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                            </button>
                        </div>

                        <div className="flex w-full items-center gap-2 md:w-auto md:justify-end">
                            <label className="relative flex-1 md:flex-none">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                                <input
                                    type="search"
                                    placeholder="Search contests..."
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    className="w-full rounded-full border px-10 py-2 text-sm outline-none transition-colors md:w-72"
                                    style={{ borderColor: 'var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                                />
                            </label>

                            {/* Refresh Button — pinned to the top-right corner on mobile, inline with the search bar from md up */}
                            <button
                                onClick={refreshContests}
                                disabled={refreshState.isRefreshing || loading || isFetching}
                                className="cx-contests-refresh absolute right-5 top-5 rounded-full border p-2 transition-all hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 md:static"
                                style={{ background: 'var(--bg-card)', borderColor: refreshState.error ? '#ef4444' : 'var(--border)', color: refreshState.error ? '#ef4444' : 'var(--text-muted)' }}
                                title={refreshState.error ? refreshState.error : refreshState.lastRefreshed ? `Last refreshed: ${refreshState.lastRefreshed.toLocaleTimeString()}` : 'Refresh contests'}
                            >
                                <RefreshCw className={`h-4 w-4 ${refreshState.isRefreshing ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>

                    <div
                        className={`cx-contests-grid grid gap-4 p-4 ${isBoth ? 'lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_388px]' : ''}`}
                    >
                        {showCalendar && (
                            <div className={`space-y-4 ${isBoth ? 'hidden lg:block' : ''}`}>
                                {mobileView === 'calendar' || isBoth ? (
                                    <ContestsCalendar
                                        events={allCalendarEvents}
                                        loading={loading}
                                        currentDate={currentDate}
                                        onNavigate={setCurrentDate}
                                        selectedDate={selectedDate}
                                        onSelectSlot={handleSelectSlot}
                                    />
                                ) : null}
                            </div>
                        )}

                        {showSidebar && (
                            <aside
                                className={
                                    isBoth
                                        ? 'cx-contests-aside hidden self-start rounded-2xl border p-3.5 lg:block'
                                        : 'cx-contests-aside rounded-2xl border p-3.5 lg:mx-4'
                                }
                                style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}
                            >
                                <ContestsSidebar
                                    upcomingContests={upcomingContests}
                                    loading={loading}
                                    error={error}
                                    currentFilter={contestFilter}
                                    onFilterChange={setContestFilter}
                                />
                            </aside>
                        )}
                    </div>
                </section>

                {/* <SiteFooter /> */}
            </div>

            {mobileFiltersOpen && (
                <div
                    className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-2 backdrop-blur-[2px] sm:p-3 lg:hidden"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setMobileFiltersOpen(false);
                    }}
                >
                    <section
                        id="mobile-contest-filters"
                        data-testid="mobile-contest-filters-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mobile-contest-filters-title"
                        className="flex max-h-[min(88dvh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-2xl"
                        style={{
                            background: 'var(--bg-card)',
                            borderColor: 'var(--border)',
                            paddingBottom: 'env(safe-area-inset-bottom)',
                        }}
                    >
                        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3.5"
                            style={{ borderColor: 'var(--border)' }}>
                            <div className="min-w-0">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-(--text-muted)">
                                    Refine schedule
                                </div>
                                <h2 id="mobile-contest-filters-title" className="mt-1 text-base font-semibold text-(--text-primary)">
                                    Contest filters
                                </h2>
                            </div>
                            <button
                                type="button"
                                autoFocus
                                onClick={() => setMobileFiltersOpen(false)}
                                aria-label="Close filters"
                                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </header>

                        <div
                            data-testid="mobile-contest-filters-content"
                            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5"
                            style={{ WebkitOverflowScrolling: 'touch' }}
                        >
                            <PlatformFilter
                                selectedPlatforms={selectedPlatforms}
                                onPlatformChange={setSelectedPlatforms}
                                difficultyFilter={difficultyFilter}
                                onDifficultyChange={setDifficultyFilter}
                                isLoading={loading || isFetching}
                                presentation="inline"
                            />
                        </div>

                        <footer className="shrink-0 border-t px-4 py-3"
                            style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}>
                            <button
                                type="button"
                                onClick={() => setMobileFiltersOpen(false)}
                                data-testid="mobile-contest-filters-apply"
                                className="min-h-11 w-full rounded-xl px-4 text-sm font-semibold text-white"
                                style={{ background: 'var(--accent)' }}
                            >
                                Apply filters
                            </button>
                        </footer>
                    </section>
                </div>
            )}
        </main>
    );
}
