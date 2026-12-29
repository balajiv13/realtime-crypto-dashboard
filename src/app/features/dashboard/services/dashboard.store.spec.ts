import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { TickerData } from '../../../core/models/market-data.model';
import { DashboardStore } from './dashboard.store';
import { MarketDataService } from '../../../core/services/market-data';

const tick = (symbol: string, price: number, changePercent = 0): TickerData => ({
    symbol, price, changePercent, volume: 0, timestamp: 0, isUp: changePercent >= 0,
});
const tickAt = (symbol: string, price: number, timestamp: number): TickerData =>
    ({ ...tick(symbol, price), timestamp });

describe('DashboardStore', () => {
    let batches$: Subject<TickerData[]>;
    let fakeMarket: {
        getOptimizedMarketStream: () => ReturnType<Subject<TickerData[]>['asObservable']>;
        start: jest.Mock<() => void>;
        setRefreshRate: jest.Mock<(ms: number) => void>;
    };
    let store: InstanceType<typeof DashboardStore>;

    beforeEach(() => {
        batches$ = new Subject<TickerData[]>();
        fakeMarket = {
            getOptimizedMarketStream: () => batches$.asObservable(),
            start: jest.fn<() => void>(),
            setRefreshRate: jest.fn<(ms: number) => void>(),
        };
        TestBed.configureTestingModule({
            providers: [{ provide: MarketDataService, useValue: fakeMarket }],
        });
        store = TestBed.inject(DashboardStore); // onInit runs initStream
    });

    it('starts loading and kicks off the feed', () => {
        expect(store.loading()).toBe(true);
        expect(fakeMarket.start).toHaveBeenCalledTimes(1);
    });

    it('upserts batches by symbol and stops loading', () => {
        batches$.next([tick('BTCUSDT', 1), tick('ETHUSDT', 5)]);
        batches$.next([tick('BTCUSDT', 2)]);

        expect(store.count()).toBe(2);
        expect(store.entityMap()['BTCUSDT'].price).toBe(2);
        expect(store.loading()).toBe(false);
        expect(store.error()).toBeNull();
    });

    it('computes top gainer and loser', () => {
        batches$.next([tick('BTCUSDT', 1, 2.5), tick('ETHUSDT', 1, -4), tick('SOLUSDT', 1, 0.5)]);
        expect(store.topGainer()?.symbol).toBe('BTCUSDT');
        expect(store.topLoser()?.symbol).toBe('ETHUSDT');
    });

    it('resolves the selected ticker', () => {
        batches$.next([tick('BTCUSDT', 9)]);
        store.selectSymbol('BTCUSDT');
        expect(store.selected()?.price).toBe(9);
        store.selectSymbol(null);
        expect(store.selected()).toBeNull();
    });

    it('delegates refresh rate to the service and records it', () => {
        store.setRefreshRate(5000);
        expect(fakeMarket.setRefreshRate).toHaveBeenCalledWith(5000);
        expect(store.refreshMs()).toBe(5000);
    });

    it('sets an error state if the stream fails', () => {
        batches$.error(new Error('boom'));
        expect(store.loading()).toBe(false);
        expect(store.error()).toContain('Failed');
    });

    it('records price history per symbol', () => {
        batches$.next([tickAt('BTCUSDT', 1, 1000), tickAt('ETHUSDT', 5, 1000)]);
        batches$.next([tickAt('BTCUSDT', 2, 2000)]);

        expect(store.history()['BTCUSDT']).toEqual([{ t: 1000, p: 1 }, { t: 2000, p: 2 }]);
        expect(store.history()['ETHUSDT']).toEqual([{ t: 1000, p: 5 }]);
    });

    it('defaults the active symbol to the first alphabetically until one is selected', () => {
        expect(store.activeSymbol()).toBeNull();
        batches$.next([tickAt('SOLUSDT', 1, 1), tickAt('BTCUSDT', 1, 1)]);
        expect(store.activeSymbol()).toBe('BTCUSDT');

        store.selectSymbol('SOLUSDT');
        expect(store.activeSymbol()).toBe('SOLUSDT');
    });

    it('exposes the active symbol history for the chart', () => {
        batches$.next([tickAt('BTCUSDT', 1, 1000)]);
        batches$.next([tickAt('BTCUSDT', 2, 2000)]);
        expect(store.chartHistory()).toHaveLength(2);

        store.selectSymbol('NOPE');
        expect(store.chartHistory()).toEqual([]);
    });
});