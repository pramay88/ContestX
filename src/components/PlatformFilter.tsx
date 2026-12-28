'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PLATFORM_OPTIONS, DifficultyFilter } from '@/app/contests/constants';
import { PlatformIcon } from './PlatformIcon';
import { SlidersHorizontal, X } from 'lucide-react';
import { getPlatformColor } from '@/lib/platforms';

interface PlatformFilterProps {
    selectedPlatforms: string[];
    onPlatformChange: (platforms: string[]) => void;
    difficultyFilter: DifficultyFilter;
    onDifficultyChange: (value: DifficultyFilter) => void;
    isLoading: boolean;
    /** Inline presentation is used inside the mobile bottom sheet to avoid clipped popovers. */
    presentation?: 'popover' | 'inline';
}

const DIFFICULTY_OPTIONS: { key: DifficultyFilter; label: string }[] = [
    { key: 'all', label: 'All Difficulty' },
    { key: 'beginner', label: 'Beginner' },
    { key: 'intermediate', label: 'Intermediate' },
    { key: 'advanced', label: 'Advanced' },
    { key: 'mixed', label: 'Mixed' },
    { key: 'unknown', label: 'Unknown' },
];

export function PlatformFilter({
    selectedPlatforms,
    onPlatformChange,
    difficultyFilter,
    onDifficultyChange,
    isLoading,
    presentation = 'popover',
}: PlatformFilterProps) {
    const [isOpen, setIsOpen] = useState(presentation === 'inline');
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const isInline = presentation === 'inline';

    useEffect(() => {
        if (isInline) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen) {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isInline, isOpen]);

    const toggle = useCallback((value: string) => {
        if (isLoading) return;
        const next = selectedPlatforms.includes(value)
            ? selectedPlatforms.filter((platform) => platform !== value)
            : [...selectedPlatforms, value];
        onPlatformChange(next);
    }, [isLoading, onPlatformChange, selectedPlatforms]);

    const clearAll = () => {
        if (isLoading) return;
        onPlatformChange([]);
        onDifficultyChange('all');
    };

    const activeCount = selectedPlatforms.length + (difficultyFilter !== 'all' ? 1 : 0);

    return (
        <div className="relative inline-flex min-w-0" ref={rootRef}>
            {!isInline && (
                <button
                    ref={triggerRef}
                    type="button"
                    data-testid="platform-filter-trigger"
                    aria-expanded={isOpen}
                    aria-controls="platform-filter-options"
                    onClick={() => !isLoading && setIsOpen((open) => !open)}
                    disabled={isLoading}
                    className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                        fontFamily: 'var(--font-jetbrains-mono), monospace',
                        background: isOpen || activeCount > 0 ? 'var(--accent-light)' : 'var(--bg-card)',
                        borderColor: isOpen || activeCount > 0 ? 'var(--accent)' : 'var(--border)',
                        color: isOpen || activeCount > 0 ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Filters
                    {activeCount > 0 && (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                            style={{ background: 'var(--accent)' }}>
                            {activeCount}
                        </span>
                    )}
                </button>
            )}

            {isOpen && (
                <div
                    id="platform-filter-options"
                    data-testid="platform-filter-options"
                    className={`${isInline ? 'relative mt-0 w-full' : 'absolute right-0 top-full z-50 mt-2 w-60 max-w-[calc(100vw-2rem)]'} overflow-hidden rounded-2xl border`}
                    style={{
                        background: 'var(--bg-card)',
                        borderColor: 'var(--border)',
                        boxShadow: 'var(--shadow-md)',
                    }}
                >
                    <div className="flex items-center justify-between gap-2 border-b px-3 py-2"
                        style={{ borderColor: 'var(--border)', background: 'var(--bg-card-hover)' }}>
                        <span className="text-[11px] font-bold tracking-wider"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--text-muted)' }}>
                            GLOBAL FILTERS
                        </span>
                        {activeCount > 0 && (
                            <button type="button" onClick={clearAll} disabled={isLoading}
                                data-testid="platform-filter-clear"
                                className="inline-flex min-h-8 items-center gap-1 rounded-md px-1 text-[11px] font-semibold disabled:opacity-50"
                                style={{ color: 'var(--accent)' }}>
                                <X className="h-3 w-3" /> Clear
                            </button>
                        )}
                    </div>

                    <fieldset disabled={isLoading} className="min-w-0 border-0 p-1.5">
                        <legend className="sr-only">Contest platforms</legend>
                        <div className="flex max-h-64 flex-col gap-0.5 overflow-y-auto overscroll-contain">
                            {PLATFORM_OPTIONS.map((option) => {
                                const checked = selectedPlatforms.includes(option.value);
                                const color = getPlatformColor(option.value);
                                const checkboxId = `platform-filter-${option.value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

                                return (
                                    <label
                                        key={option.value}
                                        htmlFor={checkboxId}
                                        data-testid={`platform-option-${option.value}`}
                                        className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors has-[:disabled]:cursor-not-allowed"
                                        style={{ background: checked ? `${color}14` : 'transparent' }}
                                    >
                                        <input
                                            id={checkboxId}
                                            type="checkbox"
                                            name="contest-platform"
                                            value={option.value}
                                            checked={checked}
                                            disabled={isLoading}
                                            onChange={() => toggle(option.value)}
                                            className="h-4 w-4 shrink-0 cursor-pointer rounded accent-(--accent) disabled:cursor-not-allowed"
                                            style={{ accentColor: color }}
                                        />
                                        <PlatformIcon resource={option.value} className="h-3.5 w-3.5 shrink-0" />
                                        <span className="min-w-0 flex-1 text-xs font-medium"
                                            style={{ color: checked ? 'var(--text-primary)' : 'var(--text-secondary)', fontFamily: 'var(--font-inter), sans-serif' }}>
                                            {option.label}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>

                    <div className="border-t px-3 py-3" style={{ borderColor: 'var(--border)' }}>
                        <label htmlFor="contest-difficulty-filter" className="mb-2 block text-xs font-bold"
                            style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-jetbrains-mono), monospace' }}>
                            Difficulty
                        </label>
                        <select
                            id="contest-difficulty-filter"
                            data-testid="contest-difficulty-filter"
                            value={difficultyFilter}
                            disabled={isLoading}
                            onChange={(event) => onDifficultyChange(event.target.value as DifficultyFilter)}
                            className="min-h-10 w-full rounded-lg border px-3 py-2 text-xs outline-none focus-visible:ring-2 disabled:opacity-50"
                            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                        >
                            {DIFFICULTY_OPTIONS.map((option) => (
                                <option key={option.key} value={option.key}>{option.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}
        </div>
    );
}
