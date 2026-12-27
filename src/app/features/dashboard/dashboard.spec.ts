import { describe, expect, it, jest } from '@jest/globals';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { TickerData } from '../../core/models/market-data.model';
import { watchlistAdapter } from '../../state/watchlist/watchlist.feature';
import { WatchlistActions } from '../../state/watchlist/watchlist.actions';
import { Dashboard } from './dashboard';
import { DashboardStore } from './services/dashboard.store';

const tick = (symbol: string, price: number): TickerData =>
  ({ symbol, price, changePercent: 1, volume: 10, timestamp: 0, isUp: true });

function setup(state: { loading: boolean; error: string | null; entities: TickerData[] }) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: DashboardStore,
        useValue: {
          loading: signal(state.loading),
          error: signal(state.error),
          entities: signal(state.entities),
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
  return fixture.nativeElement as HTMLElement;
}

describe('Dashboard', () => {
  it('shows a waiting message while loading', () => {
    expect(setup({ loading: true, error: null, entities: [] }).textContent).toContain('Waiting');
  });

  it('shows an alert when the stream fails', () => {
    const el = setup({ loading: false, error: 'boom', entities: [] });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('boom');
  });

  it('renders one card per ticker and marks watched symbols', () => {
    const el = setup({ loading: false, error: null, entities: [tick('BTCUSDT', 1), tick('ETHUSDT', 2)] });
    const stars = el.querySelectorAll('.star');
    expect(stars).toHaveLength(2);
    expect(stars[0].getAttribute('aria-pressed')).toBe('true');
    expect(stars[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('dispatches a watchlist toggle when a star is clicked', () => {
    const el = setup({ loading: false, error: null, entities: [tick('ETHUSDT', 2)] });
    const dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');

    (el.querySelector('.star') as HTMLButtonElement).click();

    expect(dispatch).toHaveBeenCalledWith(
      WatchlistActions.symbolToggled({ symbol: 'ETHUSDT', at: expect.any(Number) as unknown as number }),
    );
  });
});