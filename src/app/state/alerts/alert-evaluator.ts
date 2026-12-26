// alert-evaluator.ts
import { TickerData } from '../../core/models/market-data.model';
import { Alert } from './alerts.model';

export interface AlertHit {
  id: string;
  price: number;
}

export function evaluateAlerts(alerts: Alert[], tickers: TickerData[]): AlertHit[] {
  if (!alerts.length || !tickers.length) return [];

  const prices = new Map(tickers.map((t) => [t.symbol, t.price] as const));
  const hits: AlertHit[] = [];

  for (const alert of alerts) {
    if (alert.status !== 'active') continue;
    const price = prices.get(alert.symbol);
    if (price === undefined) continue;
    const crossed = alert.operator === 'above' ? price >= alert.target : price <= alert.target;
    if (crossed) hits.push({ id: alert.id, price });
  }
  return hits;
}