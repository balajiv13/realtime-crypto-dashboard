import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { provideMockStore } from '@ngrx/store/testing';
import { Observable, Subject, firstValueFrom, of } from 'rxjs';
import { TickerBatch, TickerData } from '../../core/models/market-data.model';
import { WebsocketService } from '../../core/services/websocket';
import { APP_STORAGE } from '../../core/tokens/storage.token';
import { AlertsActions } from './alerts.actions';
import { AlertsEffects } from './alerts.effects';
import { alertsAdapter } from './alerts.feature';
import { ALERTS_KEY, Alert } from './alerts.model';
import { makeAlert } from './alerts.testing';

const tick = (symbol: string, price: number): TickerData =>
  ({ symbol, price, changePercent: 0, volume: 0, timestamp: 0, isUp: true });

describe('AlertsEffects', () => {
  let actions$: Observable<Action>;
  let batches$: Subject<TickerBatch>;
  const storage = {
    getItem: jest.fn<(key: string) => string | null>(),
    setItem: jest.fn<(key: string, value: string) => void>(),
  };

  const setup = (alerts: Alert[] = []) => {
    TestBed.configureTestingModule({
      providers: [
        AlertsEffects,
        provideMockActions(() => actions$),
        provideMockStore({
          initialState: { alerts: alertsAdapter.setAll(alerts, alertsAdapter.getInitialState()) },
        }),
        { provide: APP_STORAGE, useValue: storage },
        { provide: WebsocketService, useValue: { batches$ } },
      ],
    });
    return TestBed.inject(AlertsEffects);
  };

  beforeEach(() => {
    storage.getItem.mockReset();
    storage.setItem.mockReset();
    actions$ = of();
    batches$ = new Subject<TickerBatch>();
  });

  it('hydrates from storage on startup', async () => {
    const alerts = [makeAlert()];
    storage.getItem.mockReturnValue(JSON.stringify(alerts));
    const effects = setup();
    await expect(firstValueFrom(effects.hydrate$)).resolves.toEqual(AlertsActions.hydrated({ alerts }));
  });

  it.each([
    ['created', AlertsActions.alertCreated({ alert: makeAlert() })],
    ['removed', AlertsActions.alertRemoved({ id: 'a1' })],
    ['triggered', AlertsActions.alertTriggered({ id: 'a1', price: 101, at: 1 })],
  ])('persists the list after an alert is %s', (_name, action) => {
    const alerts = [makeAlert()];
    actions$ = of(action);
    setup(alerts).persist$.subscribe();
    expect(storage.setItem).toHaveBeenCalledWith(ALERTS_KEY, JSON.stringify(alerts));
  });

  it('does not write back when hydrating', () => {
    actions$ = of(AlertsActions.hydrated({ alerts: [makeAlert()] }));
    setup([makeAlert()]).persist$.subscribe();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('triggers an active alert when a batch crosses its target', () => {
    const effects = setup([makeAlert({ operator: 'above', target: 100 })]);
    const out: Action[] = [];
    const sub = effects.evaluate$.subscribe((a) => out.push(a));

    batches$.next({ ts: 50, tickers: [tick('BTCUSDT', 101)] });

    expect(out).toEqual([AlertsActions.alertTriggered({ id: 'a1', price: 101, at: 50 })]);
    sub.unsubscribe();
  });

  it('does nothing when no alert is crossed', () => {
    const effects = setup([makeAlert({ operator: 'above', target: 100 })]);
    const out: Action[] = [];
    const sub = effects.evaluate$.subscribe((a) => out.push(a));

    batches$.next({ ts: 50, tickers: [tick('BTCUSDT', 99)] });

    expect(out).toEqual([]);
    sub.unsubscribe();
  });

  it('never re-fires an alert that is already triggered', () => {
    const effects = setup([makeAlert({ status: 'triggered' })]);
    const out: Action[] = [];
    const sub = effects.evaluate$.subscribe((a) => out.push(a));

    batches$.next({ ts: 50, tickers: [tick('BTCUSDT', 500)] });

    expect(out).toEqual([]);
    sub.unsubscribe();
  });
});