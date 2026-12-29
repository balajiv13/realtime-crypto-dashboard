/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-unused-vars */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IntersectionObserver = class {
  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds = [];

  constructor(callback: IntersectionObserverCallback) { }

  observe(target: Element) { }
  unobserve(target: Element) { }
  disconnect() { }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
};

import { describe, expect, it, jest } from '@jest/globals';
import { signal } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { TickerData } from '../../core/models/market-data.model';
import { watchlistAdapter } from '../../state/watchlist/watchlist.feature';
import { WatchlistActions } from '../../state/watchlist/watchlist.actions';
import { Dashboard } from './dashboard';
import { DashboardStore } from './services/dashboard.store';
import { PricePoint } from './utils/price-history';

const tick = (symbol: string, price: number): TickerData =>
  ({ symbol, price, changePercent: 1, volume: 10, timestamp: 0, isUp: true });

interface Options {
  loading?: boolean;
  error?: string | null;
  entities?: TickerData[];
  active?: string | null;
  history?: PricePoint[];
}

function setup({ loading = false, error = null, entities = [], active = null, history = [] }: Options = {}) {
  const selectSymbol = jest.fn<(symbol: string | null) => void>();
  TestBed.configureTestingModule({
    deferBlockBehavior: DeferBlockBehavior.Manual,
    providers: [
      {
        provide: DashboardStore,
        useValue: {
          loading: signal(loading),
          error: signal(error),
          entities: signal(entities),
          activeSymbol: signal(active),
          chartHistory: signal(history),
          selectSymbol,
        },
      },
      provideMockStore({
        initialState: {
          watchlist: watchlistAdapter.setAll(
            [{ symbol: 'BTCUSDT', addedAt: 1 }],
            watchlistAdapter.getInitialState(),
          ),
          preferences: { theme: 'dark', compactNumbers: false },
        },
      }),
    ],
  });
  const fixture = TestBed.createComponent(Dashboard);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, selectSymbol };
}

describe('Dashboard', () => {
  it('shows a waiting message while loading', () => {
    expect(setup({ loading: true }).el.textContent).toContain('Waiting');
  });

  it('shows an alert when the stream fails', () => {
    const { el } = setup({ error: 'boom' });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('boom');
  });

  it('renders one card per ticker and marks watched symbols', () => {
    const { el } = setup({ entities: [tick('BTCUSDT', 1), tick('ETHUSDT', 2)] });
    const stars = el.querySelectorAll('.star');
    expect(stars).toHaveLength(2);
    expect(stars[0].getAttribute('aria-pressed')).toBe('true');
    expect(stars[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('dispatches a watchlist toggle when a star is clicked', () => {
    const { el } = setup({ entities: [tick('ETHUSDT', 2)] });
    const dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');

    (el.querySelector('.star') as HTMLButtonElement).click();

    expect(dispatch).toHaveBeenCalledWith(
      WatchlistActions.symbolToggled({ symbol: 'ETHUSDT', at: expect.any(Number) as unknown as number }),
    );
  });

  it('selects a symbol for the chart when its Chart button is clicked', () => {
    const { el, selectSymbol } = setup({ entities: [tick('ETHUSDT', 2)], active: 'BTCUSDT' });
    (el.querySelector('.view') as HTMLButtonElement).click();
    expect(selectSymbol).toHaveBeenCalledWith('ETHUSDT');
  });

  it('has no chart area until a symbol is active', () => {
    const { el } = setup({ entities: [tick('BTCUSDT', 1)], active: null });
    expect(el.querySelector('.chart-placeholder')).toBeNull();
  });

  it('shows the chart placeholder before the deferred block loads', () => {
    const { el } = setup({ entities: [tick('BTCUSDT', 1)], active: 'BTCUSDT' });
    expect(el.querySelector('.chart-placeholder')).not.toBeNull();
  });

  it('renders the chart once the deferred block completes', async () => {
    const { fixture, el } = setup({ entities: [tick('BTCUSDT', 1)], active: 'BTCUSDT' });
    const [block] = await fixture.getDeferBlocks();

    await block.render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(el.querySelector('app-price-chart')).not.toBeNull();
  });
});