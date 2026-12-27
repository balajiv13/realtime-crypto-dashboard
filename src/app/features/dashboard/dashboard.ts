
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DashboardStore } from './services/dashboard.store';
@Component({
  selector: 'app-dashboard',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);
}