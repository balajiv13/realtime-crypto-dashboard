// alerts.actions.ts
import { createActionGroup, props } from '@ngrx/store';
import { Alert } from './alerts.model';

export const AlertsActions = createActionGroup({
  source: 'Alerts',
  events: {
    Hydrated: props<{ alerts: Alert[] }>(),
    'Alert Created': props<{ alert: Alert }>(),
    'Alert Removed': props<{ id: string }>(),
    'Alert Triggered': props<{ id: string; price: number; at: number }>(),
  },
});