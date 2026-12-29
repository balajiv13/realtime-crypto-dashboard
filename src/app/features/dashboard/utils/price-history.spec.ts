import { describe, expect, it } from '@jest/globals';
import { TickerData } from '../../../core/models/market-data.model';
import { MAX_HISTORY, PriceHistory, PricePoint, appendHistory, sliceWindow } from './price-history';

const tick = (symbol: string, price: number, timestamp: number): TickerData =>
    ({ symbol, price, timestamp, changePercent: 0, volume: 0, isUp: true });

describe('appendHistory', () => {
    it('appends per symbol without mutating the previous history', () => {
        const before = appendHistory({}, [tick('BTCUSDT', 1, 1000)]);
        const after = appendHistory(before, [tick('BTCUSDT', 2, 2000), tick('ETHUSDT', 9, 2000)]);

        expect(before['BTCUSDT']).toEqual([{ t: 1000, p: 1 }]);
        expect(after['BTCUSDT']).toEqual([{ t: 1000, p: 1 }, { t: 2000, p: 2 }]);
        expect(after['ETHUSDT']).toEqual([{ t: 2000, p: 9 }]);
    });

    it('keeps only the newest points once the cap is reached', () => {
        let history: PriceHistory = {};
        for (let i = 1; i <= MAX_HISTORY + 5; i++) {
            history = appendHistory(history, [tick('BTCUSDT', i, i * 1000)]);
        }
        const series = history['BTCUSDT'];
        expect(series).toHaveLength(MAX_HISTORY);
        expect(series[0].p).toBe(6);
        expect(series[series.length - 1].p).toBe(MAX_HISTORY + 5);
    });

    it('ignores duplicate and out-of-order timestamps', () => {
        const start = appendHistory({}, [tick('BTCUSDT', 1, 2000)]);
        const same = appendHistory(start, [tick('BTCUSDT', 5, 2000)]);
        const older = appendHistory(same, [tick('BTCUSDT', 6, 1000)]);
        expect(older['BTCUSDT']).toEqual([{ t: 2000, p: 1 }]);
    });

    it('returns the same reference for an empty batch', () => {
        const history = appendHistory({}, [tick('BTCUSDT', 1, 1000)]);
        expect(appendHistory(history, [])).toBe(history);
    });
});

describe('sliceWindow', () => {
    const points: PricePoint[] = Array.from({ length: 10 }, (_, i) => ({ t: i * 1000, p: i }));

    it('keeps points within the window, measured from the newest point', () => {
        expect(sliceWindow(points, 3000).map((p) => p.t)).toEqual([6000, 7000, 8000, 9000]);
    });

    it('keeps everything when the window is larger than the data', () => {
        expect(sliceWindow(points, 60_000)).toHaveLength(10);
    });

    it('handles an empty series', () => {
        expect(sliceWindow([], 1000)).toEqual([]);
    });
});