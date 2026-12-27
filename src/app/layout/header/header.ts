
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';
import { PreferencesActions } from '../../state/preferences/preferences.actions';
import { selectTheme } from '../../state/preferences/preferences.feature';
import { ConnectionBadge } from '../../shared/components/connection-badge/connection-badge';
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, ConnectionBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {

  private readonly store = inject(Store);
  private readonly theme = this.store.selectSignal(selectTheme);
  protected readonly nextTheme = computed(() => (this.theme() === 'dark' ? 'light' : 'dark'));

  protected toggleTheme(): void {
    this.store.dispatch(PreferencesActions.themeChanged({ theme: this.nextTheme() }));
  }
}
