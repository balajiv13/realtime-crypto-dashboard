import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideTickerWorker } from './core/workers/ticker-worker.provider';
import { provideState, provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { connectionFeature } from './state/connection/connection.feature';
import { ConnectionEffects } from './state/connection/connection.effects';
import { preferencesFeature } from './state/preferences/preferences.feature';
import { PreferencesEffects } from './state/preferences/preferences.effects';
import { WatchlistEffects } from './state/watchlist/watchlist.effects';
import { watchlistFeature } from './state/watchlist/watchlist.feature';
import { alertsFeature } from './state/alerts/alerts.feature';
import { AlertsEffects } from './state/alerts/alerts.effects';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideTickerWorker(),
    provideStore(),
    provideState(connectionFeature),
    provideState(preferencesFeature),
    provideState(watchlistFeature),
    provideState(alertsFeature),
    provideEffects(ConnectionEffects, PreferencesEffects, WatchlistEffects, AlertsEffects),
  ]
};
