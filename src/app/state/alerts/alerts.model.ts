// alerts.model.ts
import { AppStorage } from '../../core/tokens/storage.token';

export const ALERT_OPERATORS = ['above', 'below'] as const;
export type AlertOperator = (typeof ALERT_OPERATORS)[number];

export const ALERT_STATUSES = ['active', 'triggered'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];

export interface Alert {
  id: string;
  symbol: string;
  operator: AlertOperator;
  target: number;
  status: AlertStatus;
  createdAt: number;
  triggeredAt: number | null;
  triggerPrice: number | null;
}

export const ALERTS_KEY = 'pulse.alerts';
export const MAX_ALERTS = 100;
const SYMBOL_PATTERN = /^[A-Z0-9]{3,20}$/;

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

function toAlert(entry: unknown): Alert | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const a = entry as Record<string, unknown>;
  const { id, symbol, operator, status } = a;
  const target = num(a['target']);
  const createdAt = num(a['createdAt']);

  if (typeof id !== 'string' || id === '') return null;
  if (typeof symbol !== 'string' || !SYMBOL_PATTERN.test(symbol)) return null;
  if (!ALERT_OPERATORS.includes(operator as AlertOperator)) return null;
  if (!ALERT_STATUSES.includes(status as AlertStatus)) return null;
  if (target === null || target <= 0 || createdAt === null) return null;

  return {
    id, symbol, target, createdAt,
    operator: operator as AlertOperator,
    status: status as AlertStatus,
    triggeredAt: num(a['triggeredAt']),
    triggerPrice: num(a['triggerPrice']),
  };
}

/** Never trust persisted data: validate each entry, drop bad ones, dedupe, cap. */
export function readAlerts(storage: Pick<AppStorage, 'getItem'>): Alert[] {
  try {
    const raw = storage.getItem(ALERTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();
    const alerts: Alert[] = [];
    for (const entry of parsed) {
      const alert = toAlert(entry);
      if (!alert || seen.has(alert.id)) continue;
      seen.add(alert.id);
      alerts.push(alert);
    }
    return alerts.slice(0, MAX_ALERTS);
  } catch {
    return [];
  }
}