import { describe, expect, it } from '@jest/globals';
import { ALERTS_KEY, MAX_ALERTS, readAlerts } from './alerts.model';
import { makeAlert } from './alerts.testing';

const storageWith = (value: string | null) => ({
  getItem: (key: string) => (key === ALERTS_KEY ? value : null),
});

describe('readAlerts', () => {
  it('returns an empty list when nothing is stored', () => {
    expect(readAlerts(storageWith(null))).toEqual([]);
  });

  it('reads valid alerts', () => {
    const alerts = [makeAlert(), makeAlert({ id: 'a2', status: 'triggered', triggeredAt: 5, triggerPrice: 101 })];
    expect(readAlerts(storageWith(JSON.stringify(alerts)))).toEqual(alerts);
  });

  it('drops invalid entries and duplicates', () => {
    const raw = JSON.stringify([
      makeAlert({ id: 'ok' }),
      makeAlert({ id: 'ok' }),
      { ...makeAlert({ id: 'bad-op' }), operator: 'sideways' },
      { ...makeAlert({ id: 'bad-status' }), status: 'done' },
      makeAlert({ id: 'bad-target', target: -5 }),
      makeAlert({ id: 'bad-symbol', symbol: 'btc!' }),
      { ...makeAlert({ id: 'no-created' }), createdAt: 'x' },
      { symbol: 'BTCUSDT' },
      null,
      42,
    ]);
    expect(readAlerts(storageWith(raw)).map((a) => a.id)).toEqual(['ok']);
  });

  it('nulls bad trigger fields instead of rejecting the alert', () => {
    const raw = JSON.stringify([{ ...makeAlert(), triggeredAt: 'later', triggerPrice: 'high' }]);
    const [alert] = readAlerts(storageWith(raw));
    expect(alert.triggeredAt).toBeNull();
    expect(alert.triggerPrice).toBeNull();
  });

  it('caps the list size', () => {
    const many = Array.from({ length: MAX_ALERTS + 5 }, (_, i) => makeAlert({ id: `a${i}` }));
    expect(readAlerts(storageWith(JSON.stringify(many)))).toHaveLength(MAX_ALERTS);
  });

  it('falls back to empty on corrupt data or a throwing storage', () => {
    expect(readAlerts(storageWith('{not json'))).toEqual([]);
    expect(readAlerts(storageWith('{"a":1}'))).toEqual([]);
    expect(readAlerts({ getItem: () => { throw new Error('denied'); } })).toEqual([]);
  });
});