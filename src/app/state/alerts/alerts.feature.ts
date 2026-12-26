// alerts.feature.ts
import { EntityState, createEntityAdapter } from '@ngrx/entity';
import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { AlertsActions } from './alerts.actions';
import { Alert } from './alerts.model';

export type AlertsState = EntityState<Alert>;

export const alertsAdapter = createEntityAdapter<Alert>({
  selectId: (alert) => alert.id,
  sortComparer: (a, b) => a.createdAt - b.createdAt,
});

export const alertsFeature = createFeature({
  name: 'alerts',
  reducer: createReducer(
    alertsAdapter.getInitialState(),
    on(AlertsActions.hydrated, (state, { alerts }) => alertsAdapter.setAll(alerts, state)),
    on(AlertsActions.alertCreated, (state, { alert }) => alertsAdapter.addOne(alert, state)),
    on(AlertsActions.alertRemoved, (state, { id }) => alertsAdapter.removeOne(id, state)),
    on(AlertsActions.alertTriggered, (state, { id, price, at }) =>
      alertsAdapter.updateOne(
        { id, changes: { status: 'triggered', triggeredAt: at, triggerPrice: price } },
        state,
      ),
    ),
  ),
  extraSelectors: ({ selectAlertsState }) => {
    const { selectAll } = alertsAdapter.getSelectors(selectAlertsState);
    return {
      selectAllAlerts: selectAll,
      selectActiveAlerts: createSelector(selectAll, (alerts) =>
        alerts.filter((a) => a.status === 'active')),
      selectTriggeredAlerts: createSelector(selectAll, (alerts) =>
        alerts.filter((a) => a.status === 'triggered')),
    };
  },
});

export const { selectAlertsState, selectAllAlerts, selectActiveAlerts, selectTriggeredAlerts } =
  alertsFeature;