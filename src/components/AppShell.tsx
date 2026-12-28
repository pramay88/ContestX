'use client';

import { useEffect, useState } from 'react';
import { Home, CalendarDays, Info, Mail } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ContestaLogo } from '@/components/ContestaLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AccountMenu } from '@/components/auth/AccountMenu';

const NAV_ITEMS = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/contests', label: 'Contests', icon: CalendarDays },
    { href: '/about', label: 'About', icon: Info },
    { href: '/contact', label: 'Contact', icon: Mail },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [navVisible, setNavVisible] = useState(true);

    const isActive = (href: string) =>
        href === '/'
            ? pathname === '/'
            : pathname === href || pathname.startsWith(`${href}/`);

    // Restore navigation immediately when a navigation link is clicked.
    const handleNavigation = () => {
        setNavVisible(true);
    };

    // Hide navigation while scrolling down and reveal it while scrolling up.
    useEffect(() => {
        let previousScrollY = window.scrollY;
        let ticking = false;
        let animationFrameId = 0;

        const handleScroll = () => {
            if (ticking) return;

            ticking = true;

            animationFrameId = window.requestAnimationFrame(() => {
                const currentScrollY = window.scrollY;
                const difference = currentScrollY - previousScrollY;

                if (currentScrollY < 80) {
                    setNavVisible(true);
                } else if (difference > 6) {
                    setNavVisible(false);
                } else if (difference < -6) {
                    setNavVisible(true);
                }

                previousScrollY = currentScrollY;
                ticking = false;
            });
        };

        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <div className="min-h-screen overflow-x-clip bg-(--bg-page) text-(--text-primary)">

            {/* Desktop floating navbar */}
            <header
                className={`
                    pointer-events-none fixed inset-x-0 top-4 z-50
                    hidden justify-center px-3 sm:top-5 md:flex
                    transition-all duration-300 ease-out
                    motion-reduce:transition-none
                    ${navVisible
                        ? 'translate-y-0 opacity-100 pointer-events-auto'
                        : '-translate-y-28 opacity-0 pointer-events-none'
                    }
                `}
            >
                <div
                    className="pointer-events-auto flex h-[58px] w-full max-w-[880px] items-center justify-between gap-3 rounded-full border px-3 shadow-lg backdrop-blur-2xl sm:px-5"
                    style={{
                        background: 'var(--bg-header)',
                        borderColor: 'var(--border)',
                        boxShadow: '0 8px 35px rgba(0,0,0,0.09)',
                    }}
                >
                    {/* Brand */}
                    <Link
                        href="/"
                        onClick={handleNavigation}
                        aria-label="ContestX home"
                        className="flex shrink-0 items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
                    >
                        <ContestaLogo className="h-8 w-8" />

                        <span className="text-[18px] font-extrabold tracking-[-0.06em]">
                            Contest
                            <span style={{ color: 'var(--accent)' }}>X</span>
                        </span>
                    </Link>

                    {/* Navigation links */}
                    <nav
                        aria-label="Main navigation"
                        className="flex items-center gap-0.5"
                    >
                        {NAV_ITEMS.map((item) => {
                            const active = isActive(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={handleNavigation}
                                    aria-current={active ? 'page' : undefined}
                                    className="relative rounded-full px-3.5 py-2 text-[12px] font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
                                    style={{
                                        color: active
                                            ? 'var(--text-primary)'
                                            : 'var(--text-muted)',
                                        background: active
                                            ? 'var(--bg-card)'
                                            : 'transparent',
                                    }}
                                >
                                    {active && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full"
                                            style={{ background: 'var(--accent)' }}
                                        />
                                    )}

                                    <span className={active ? 'pl-2' : ''}>
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Account and theme */}
                    <div className="flex shrink-0 items-center gap-2">
                        <AccountMenu />
                        <ThemeToggle />
                    </div>
                </div>
            </header>

            {/* Mobile brand header */}
            <header className="flex h-[58px] items-center justify-between px-4 md:hidden">
                <Link
                    href="/"
                    onClick={handleNavigation}
                    aria-label="ContestX home"
                    className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
                >
                    <ContestaLogo className="h-8 w-8 shrink-0" />

                    <span className="text-[1.3rem] font-extrabold tracking-[-0.065em]">
                        Contest
                        <span style={{ color: 'var(--accent)' }}>X</span>
                    </span>
                </Link>

                <div className="flex shrink-0 items-center gap-2">
                    <AccountMenu />
                    <ThemeToggle />
                </div>
            </header>

            {/* Mobile floating bottom navigation */}
            <nav
                aria-label="Mobile navigation"
                className={`
                    fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 md:hidden
                    transition-all duration-300 ease-out
                    motion-reduce:transition-none
                    ${navVisible
                        ? 'translate-y-0 opacity-100'
                        : 'translate-y-28 opacity-0 pointer-events-none'
                    }
                `}
                style={{
                    bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                }}
            >
                <div
                    className="flex w-full max-w-[440px] items-center justify-around gap-1 rounded-full border p-1.5 shadow-2xl backdrop-blur-2xl"
                    style={{
                        background: 'var(--bg-header)',
                        borderColor: 'var(--border)',
                        boxShadow: '0 8px 35px rgba(0,0,0,0.15)',
                    }}
                >
                    {NAV_ITEMS.map((item) => {
                        const active = isActive(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={handleNavigation}
                                aria-current={active ? 'page' : undefined}
                                className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
                                style={{
                                    color: active
                                        ? 'var(--text-primary)'
                                        : 'var(--text-muted)',
                                    background: active
                                        ? 'var(--bg-card)'
                                        : 'transparent',
                                }}
                            >
                                <item.icon
                                    aria-hidden="true"
                                    size={18}
                                    strokeWidth={active ? 2.4 : 1.8}
                                    style={{
                                        color: active
                                            ? 'var(--accent)'
                                            : 'var(--text-muted)',
                                    }}
                                />

                                <span className="truncate text-[10px] font-semibold">
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Page content */}
            <main className="cx-app-main min-w-0 md:pb-0 md:pt-20">
                {children}
            </main>
        </div>
    );
}