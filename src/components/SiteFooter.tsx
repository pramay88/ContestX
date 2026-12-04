import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import { ContestaLogo } from "@/components/ContestaLogo";

const FOOTER_LINKS = [
    { href: "/contests", label: "Contests" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
] as const;

export function SiteFooter() {
    return (
        <footer className="border-t border-(--border)">

            <div className="mx-auto max-w-[1300px] px-4 py-12 md:px-6 md:py-14">

                {/* Main footer */}
                <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">

                    {/* Brand */}
                    <div className="max-w-md space-y-4">
                        <Link
                            href="/"
                            aria-label="ContestX home"
                            className="inline-flex items-center gap-2.5"
                        >
                            <ContestaLogo className="h-8 w-8" />

                            <span className="font-mono text-base font-bold tracking-tight text-(--text-primary)">
                                Contest<span className="text-(--accent)">X</span>
                            </span>
                        </Link>

                        <p className="max-w-sm text-sm leading-7 text-(--text-secondary)">
                            Discover and track competitive programming contests
                            across platforms. Spend less time searching and
                            more time solving.
                        </p>

                        <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-(--text-muted)">
                            Built for competitive programmers
                            <span className="h-1.5 w-1.5 rounded-full bg-(--accent)" />
                        </span>
                    </div>

                    {/* Navigation */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:gap-16">

                        <div>
                            <h3 className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-(--text-muted)">
                                Explore
                            </h3>

                            <nav className="flex flex-col gap-3">
                                {FOOTER_LINKS.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className="w-fit text-sm text-(--text-secondary) transition-colors hover:text-(--accent)"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </div>

                        <div>
                            <h3 className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-(--text-muted)">
                                Connect
                            </h3>

                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-2 text-sm text-(--text-secondary) transition-colors hover:text-(--accent)"
                            >
                                Send feedback
                                <ArrowUpRight size={14} />
                            </Link>

                            {/* Add your actual repository URL here when available. */}
                        </div>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-12 flex flex-col gap-3 border-t border-(--border) pt-6 text-xs text-(--text-muted) sm:flex-row sm:items-center sm:justify-between">

                    <span>
                        © {new Date().getFullYear()} ContestX. All rights reserved.
                    </span>

                    <span className="font-mono tracking-wide">
                        DISCOVER. PLAN. COMPETE.
                    </span>
                </div>
            </div>
        </footer>
    );
}
