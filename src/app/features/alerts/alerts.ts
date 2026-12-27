import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-alerts',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alerts.html',
  styleUrl: './alerts.scss',
})
export class Alerts { }
