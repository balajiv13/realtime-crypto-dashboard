import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { ConnectionStatus } from '../../../core/models/market-data.model';
import { selectStatus } from '../../../state/connection/connection.feature';

const LABELS: Record<ConnectionStatus, string> = {
  connecting: 'Connecting',
  open: 'Live',
  closed: 'Offline',
};


@Component({
  selector: 'app-connection-badge',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './connection-badge.html',
  styleUrl: './connection-badge.scss',
})
export class ConnectionBadge {
  protected readonly status = inject(Store).selectSignal(selectStatus);
  protected readonly label = computed(() => LABELS[this.status()]);
}
