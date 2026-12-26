import { describe, expect, it } from '@jest/globals';
import { AlertsActions } from './alerts.actions';
import { alertsFeature, selectActiveAlerts, selectAllAlerts, selectTriggeredAlerts } from './alerts.feature';
import { Alert } from './alerts.model';
import { makeAlert } from './alerts.testing';

const { reducer } = alertsFeature;
const hydrated = (alerts: Alert[]) => reducer(undefined, AlertsActions.hydrated({ alerts }));

describe('alerts feature', () => {
  it('starts empty', () => {
    expect(reducer(undefined, { type: '@@init' }).ids).toEqual([]);
  });

  it('hydrates sorted by createdAt', () => {
    const state = hydrated([makeAlert({ id: 'late', createdAt: 9 }), makeAlert({ id: 'early', createdAt: 1 })]);
    expect(state.ids).toEqual(['early', 'late']);
  });

  it('creates and removes an alert', () => {
    const created = reducer(hydrated([]), AlertsActions.alertCreated({ alert: makeAlert() }));
    expect(created.ids).toEqual(['a1']);
    expect(reducer(created, AlertsActions.alertRemoved({ id: 'a1' })).ids).toEqual([]);
  });

  it('marks an alert triggered with its time and price', () => {
    const state = reducer(hydrated([makeAlert()]), AlertsActions.alertTriggered({ id: 'a1', price: 101, at: 9 }));
    expect(state.entities['a1']).toMatchObject({ status: 'triggered', triggeredAt: 9, triggerPrice: 101 });
  });

  it('ignores a trigger for an unknown id', () => {
    const state = reducer(hydrated([makeAlert()]), AlertsActions.alertTriggered({ id: 'nope', price: 1, at: 1 }));
    expect(state.entities['nope']).toBeUndefined();
    expect(state.ids).toEqual(['a1']);
  });

  it('splits active and triggered alerts in selectors', () => {
    const alerts = alertsFeature.name &&
      hydrated([makeAlert({ id: 'a1' }), makeAlert({ id: 'a2', status: 'triggered' })]);
    const root = { alerts };
    expect(selectAllAlerts(root)).toHaveLength(2);
    expect(selectActiveAlerts(root).map((a) => a.id)).toEqual(['a1']);
    expect(selectTriggeredAlerts(root).map((a) => a.id)).toEqual(['a2']);
  });
});