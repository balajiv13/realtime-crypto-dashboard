import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { TickerData } from '../../../../core/models/market-data.model';
import { formatPercent, formatPrice, formatVolume } from '../../../../shared/utils/format';

type Direction = 'up' | 'down' | 'flat';
@Component({
  selector: 'app-ticker-card',
  imports: [],
  templateUrl: './ticker-card.html',
  styleUrl: './ticker-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TickerCard {
  readonly ticker = input.required<TickerData>();
  readonly watched = input(false);
  readonly compact = input(false);
  readonly selected = input(false);
  readonly viewChart = output<string>();
  readonly toggleWatch = output<string>();

  /** linkedSignal gives access to the previous value, so we can compare prices tick to tick. */
  private readonly tick = linkedSignal<TickerData, { prev: number; price: number; n: number }>({
    source: this.ticker,
    computation: (t, previous) => ({
      prev: previous?.value.price ?? t.price,
      price: t.price,
      n: (previous?.value.n ?? 0) + (previous && previous.value.price !== t.price ? 1 : 0),
    }),
  });

  protected readonly direction = computed<Direction>(() => {
    const { price, prev } = this.tick();
    return price > prev ? 'up' : price < prev ? 'down' : 'flat';
  });

  /** Alternating suffix restarts the CSS animation on consecutive same-direction ticks. */
  protected readonly flashClass = computed(() =>
    this.direction() === 'flat' ? '' : `flash-${this.direction()}-${this.tick().n % 2}`,
  );

  protected readonly price = computed(() => formatPrice(this.ticker().price));
  protected readonly change = computed(() => formatPercent(this.ticker().changePercent));
  protected readonly volume = computed(() => formatVolume(this.ticker().volume, this.compact()));
}