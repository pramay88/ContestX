export function normalizeDateTime(value: string): string {
    if (!value) {
        return '';
    }

    // Provider timestamps without an explicit zone are treated as UTC.
    let normalized = value.trim().replace(' ', 'T');
    const hasOffset = /([Zz]|[+-]\d{2}:?\d{2})$/.test(normalized);

    if (!hasOffset) {
        normalized = `${normalized}Z`;
    }

    const parsed = new Date(normalized);

    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

/**
 * The application uses zero-indexed months internally, matching Date.
 */
export function getContestDateRange(month?: number, year?: number) {
    const now = new Date();
    const targetMonth = month ?? now.getMonth();
    const targetYear = year ?? now.getFullYear();

    const startOfMonth = new Date(targetYear, targetMonth, 1);
    const endOfMonth = new Date(
        targetYear,
        targetMonth + 1,
        0,
        23,
        59,
        59
    );

    return {
        start: startOfMonth.toISOString(),
        end: endOfMonth.toISOString(),
    };
}
