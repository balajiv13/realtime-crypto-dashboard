
import { describe, expect, it } from '@jest/globals';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TickerData } from '../../core/models/market-data.model';
import { Dashboard } from './dashboard';
import { DashboardStore } from './services/dashboard.store';

const tick = (symbol: string, price: number): TickerData =>
  ({ symbol, price, changePercent: 0, volume: 0, timestamp: 0, isUp: true });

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

  it('lists the tickers', () => {
    const el = setup({ loading: false, error: null, entities: [tick('BTCUSDT', 1), tick('ETHUSDT', 2)] });
    expect(el.querySelectorAll('li')).toHaveLength(2);
  });
});