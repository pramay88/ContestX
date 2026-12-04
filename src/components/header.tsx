'use client';

import { ContestaLogo } from '@/components/ContestaLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CalendarDays, List, Search } from 'lucide-react';
import Link from 'next/link';

interface HeaderProps {
    search: string;
    onSearchChange: (v: string) => void;
    mobileView: 'calendar' | 'list';
    onMobileViewChange: (v: 'calendar' | 'list') => void;
}

const MOBILE_VIEWS = [
    { id: 'calendar', label: 'Calendar view', icon: CalendarDays },
    { id: 'list', label: 'List view', icon: List },
] as const;

export function Header({
    search,
    onSearchChange,
    mobileView,
    onMobileViewChange,
}: HeaderProps) {
    return (
        <header className="sticky top-0 z-40 border-b border-(--border) bg-(--bg-header)/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 md:px-6">

                {/* Brand */}
                <Link
                    href="/"
                    aria-label="ContestX home"
                    className="group flex shrink-0 items-center gap-2.5"
                >
                    <ContestaLogo className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />

                    <span className="font-mono text-[17px] font-bold tracking-tight text-(--text-primary)">
                        Contest<span className="text-(--accent)">X</span>
                    </span>
                </Link>

                <div className="flex-1" />

                {/* Desktop controls */}
                <div className="hidden items-center gap-3 sm:flex">
                    <label className="relative block">
                        <span className="sr-only">Search contests</span>

                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-muted)"
                        />

                        <input
                            type="search"
                            placeholder="Find a contest..."
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="w-52 rounded-xl border border-(--border) bg-(--bg-card) py-2.5 pl-10 pr-4 text-xs text-(--text-primary) outline-none transition-all placeholder:text-(--text-muted) focus:border-(--accent) focus:ring-2 focus:ring-(--accent)/10 md:w-64"
                        />
                    </label>

                    <ThemeToggle />
                </div>

                {/* Mobile controls */}
                <div className="flex items-center gap-2 sm:hidden">
                    <ThemeToggle />

                    <div className="flex items-center gap-1 rounded-xl border border-(--border) bg-(--bg-card) p-1">
                        {MOBILE_VIEWS.map(({ id, label, icon: Icon }) => {
                            const active = mobileView === id;

                            return (
                                <button
                                    key={id}
                                    type="button"
                                    aria-label={label}
                                    aria-pressed={active}
                                    onClick={() => onMobileViewChange(id)}
                                    className={`rounded-lg p-2 transition-colors ${active
                                        ? 'bg-(--accent) text-white'
                                        : 'text-(--text-secondary) hover:bg-(--bg-card-hover)'
                                        }`}
                                >
                                    <Icon className="h-4 w-4" />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </header>
    );
}
