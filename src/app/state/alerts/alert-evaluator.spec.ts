import { describe, expect, it } from '@jest/globals';
import { TickerData } from '../../core/models/market-data.model';
import { evaluateAlerts } from './alert-evaluator';
import { makeAlert } from './alerts.testing';

const tick = (symbol: string, price: number): TickerData =>
  ({ symbol, price, changePercent: 0, volume: 0, timestamp: 0, isUp: true });

describe('evaluateAlerts', () => {
  it('fires an "above" alert when price reaches or passes the target', () => {
    const alerts = [makeAlert({ operator: 'above', target: 100 })];
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 99.9)])).toEqual([]);
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 100)])).toEqual([{ id: 'a1', price: 100 }]);
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 120)])).toHaveLength(1);
  });

  it('fires a "below" alert when price reaches or drops under the target', () => {
    const alerts = [makeAlert({ operator: 'below', target: 100 })];
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 100.1)])).toEqual([]);
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 100)])).toHaveLength(1);
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 80)])).toHaveLength(1);
  });

  it('ignores already-triggered alerts', () => {
    const alerts = [makeAlert({ status: 'triggered' })];
    expect(evaluateAlerts(alerts, [tick('BTCUSDT', 500)])).toEqual([]);
  });

  it('ignores alerts whose symbol is not in the batch', () => {
    expect(evaluateAlerts([makeAlert()], [tick('ETHUSDT', 500)])).toEqual([]);
  });

  it('returns every hit from one batch', () => {
    const alerts = [makeAlert({ id: 'a1' }), makeAlert({ id: 'a2', symbol: 'ETHUSDT', target: 10 })];
    const hits = evaluateAlerts(alerts, [tick('BTCUSDT', 150), tick('ETHUSDT', 20)]);
    expect(hits.map((h) => h.id)).toEqual(['a1', 'a2']);
  });

  it('handles empty inputs', () => {
    expect(evaluateAlerts([], [tick('BTCUSDT', 1)])).toEqual([]);
    expect(evaluateAlerts([makeAlert()], [])).toEqual([]);
  });
});