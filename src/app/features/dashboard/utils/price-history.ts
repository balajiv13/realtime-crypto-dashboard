import { TickerData } from '../../../core/models/market-data.model';

export interface PricePoint {
    t: number;
    p: number;
}

export type PriceHistory = Record<string, PricePoint[]>;

export const MAX_HISTORY = 300; // 5 minutes at one point per second

/** Immutable append, capped per symbol. Ignores duplicate or out-of-order timestamps. */
export function appendHistory(
    history: PriceHistory,
    tickers: TickerData[],
    max = MAX_HISTORY,
): PriceHistory {
    if (!tickers.length) return history;

    const next: PriceHistory = { ...history };
    for (const ticker of tickers) {
        const series = next[ticker.symbol] ?? [];
        const last = series[series.length - 1];
        if (last && last.t >= ticker.timestamp) continue;

        const appended = [...series, { t: ticker.timestamp, p: ticker.price }];
        next[ticker.symbol] = appended.length > max ? appended.slice(appended.length - max) : appended;
    }
    return next;
}

/** Points inside the last `windowMs`, measured from the newest point (not the wall clock). */
export function sliceWindow(points: PricePoint[], windowMs: number): PricePoint[] {
    const last = points[points.length - 1];
    if (!last) return points;

    const start = last.t - windowMs;
    let i = points.length - 1;
    while (i > 0 && points[i - 1].t >= start) i--;
    return points.slice(i);
}