import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { selectCompactNumbers } from '../../state/preferences/preferences.feature';
import { WatchlistActions } from '../../state/watchlist/watchlist.actions';
import { selectSymbols } from '../../state/watchlist/watchlist.feature';
import { PriceChart } from './components/price-chart/price-chart';
import { TickerCard } from './components/ticker-card/ticker-card';
import { DashboardStore } from './services/dashboard.store';
@Component({
  selector: 'app-dashboard',
  imports: [TickerCard, PriceChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);
  private readonly appStore = inject(Store);

  private readonly symbols = this.appStore.selectSignal(selectSymbols);
  protected readonly compact = this.appStore.selectSignal(selectCompactNumbers);
  protected readonly watchedSymbols = computed(() => new Set(this.symbols()));

  protected toggleWatch(symbol: string): void {
    this.appStore.dispatch(WatchlistActions.symbolToggled({ symbol, at: Date.now() }));
  }
}