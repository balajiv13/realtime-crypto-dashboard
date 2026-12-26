import { Alert } from './alerts.model';

export const makeAlert = (over: Partial<Alert> = {}): Alert => ({
  id: 'a1', symbol: 'BTCUSDT', operator: 'above', target: 100, status: 'active',
  createdAt: 1, triggeredAt: null, triggerPrice: null, ...over,
});