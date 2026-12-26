// alerts.effects.ts
import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { defer, filter, map, mergeMap, of, tap, withLatestFrom } from 'rxjs';
import { WebsocketService } from '../../core/services/websocket';
import { APP_STORAGE } from '../../core/tokens/storage.token';
import { evaluateAlerts } from './alert-evaluator';
import { AlertsActions } from './alerts.actions';
import { selectActiveAlerts, selectAllAlerts } from './alerts.feature';
import { ALERTS_KEY, readAlerts } from './alerts.model';

@Injectable()
export class AlertsEffects {
  private readonly actions$ = inject(Actions);
  private readonly store = inject(Store);
  private readonly storage = inject(APP_STORAGE);
  private readonly ws = inject(WebsocketService);

  readonly hydrate$ = createEffect(() =>
    defer(() => of(AlertsActions.hydrated({ alerts: readAlerts(this.storage) }))),
  );

  readonly persist$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AlertsActions.alertCreated, AlertsActions.alertRemoved, AlertsActions.alertTriggered),
        withLatestFrom(this.store.select(selectAllAlerts)),
        tap(([, alerts]) => this.storage.setItem(ALERTS_KEY, JSON.stringify(alerts))),
      ),
    { dispatch: false },
  );

  /** Reads the raw ingestion stream on purpose, not the UI-optimized one. */
  readonly evaluate$ = createEffect(() =>
    this.ws.batches$.pipe(
      withLatestFrom(this.store.select(selectActiveAlerts)),
      map(([batch, active]) => ({ at: batch.ts, hits: evaluateAlerts(active, batch.tickers) })),
      filter(({ hits }) => hits.length > 0),
      mergeMap(({ at, hits }) =>
        hits.map(({ id, price }) => AlertsActions.alertTriggered({ id, price, at })),
      ),
    ),
  );
}