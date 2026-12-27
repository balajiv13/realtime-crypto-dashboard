import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-watchlist',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './watchlist.html',
  styleUrl: './watchlist.scss',
})
export class Watchlist { }
