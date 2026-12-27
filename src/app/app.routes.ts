import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    {
        path: 'dashboard',
        loadComponent: () =>
            import('./features/dashboard/dashboard').then((m) => m.Dashboard),
    },
    {
        path: 'watchlist',
        loadComponent: () =>
            import('./features/watchlist/watchlist').then((m) => m.Watchlist),
    },
    {
        path: 'alerts',
        loadComponent: () =>
            import('./features/alerts/alerts').then((m) => m.Alerts),
    },
    { path: '**', redirectTo: 'dashboard' },
];