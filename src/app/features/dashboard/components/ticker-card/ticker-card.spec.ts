
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TickerData } from '../../../../core/models/market-data.model';
import { TickerCard } from './ticker-card';


const tick = (price: number, over: Partial<TickerData> = {}): TickerData => ({
  symbol: 'BTCUSDT', price, changePercent: 2.5, volume: 1234567, timestamp: 0, isUp: true, ...over,
});

describe('TickerCard', () => {
  let fixture: ComponentFixture<TickerCard>;
  const el = () => fixture.nativeElement as HTMLElement;
  const card = () => el().querySelector('.card') as HTMLElement;
  const setTicker = (t: TickerData) => {
    fixture.componentRef.setInput('ticker', t);
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TickerCard);
    setTicker(tick(100));
  });

  it('renders symbol, price, change and volume', () => {
    expect(el().textContent).toContain('BTCUSDT');
    expect(el().querySelector('.price')?.textContent).toContain('$100.0000');
    expect(el().querySelector('.change')?.textContent).toContain('+2.50%');
    expect(el().querySelector('.volume')?.textContent).toContain('1,234,567');
  });

  it('does not flash on first render', () => {
    expect(card().getAttribute('data-direction')).toBe('flat');
    expect(card().className).not.toMatch(/flash/);
  });

  it('flashes up on a higher price and down on a lower one', () => {
    setTicker(tick(101));
    expect(card().getAttribute('data-direction')).toBe('up');
    expect(card().className).toMatch(/flash-up/);

    setTicker(tick(99));
    expect(card().getAttribute('data-direction')).toBe('down');
    expect(card().className).toMatch(/flash-down/);
  });

  it('stops flashing when the price is unchanged', () => {
    setTicker(tick(101));
    setTicker(tick(101));
    expect(card().getAttribute('data-direction')).toBe('flat');
  });

  it('alternates the flash class so the animation restarts', () => {
    setTicker(tick(101));
    const first = card().className;
    setTicker(tick(102));
    expect(card().className).not.toBe(first);
  });

  it('does not update when the same object is mutated in place (OnPush contract)', () => {
    const t = tick(100);
    setTicker(t);
    t.price = 105;
    setTicker(t);
    expect(el().querySelector('.price')?.textContent).toContain('$100.0000');
  });

  it('shows the compact volume when asked', () => {
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();
    expect(el().querySelector('.volume')?.textContent).toContain('1.23M');
  });

  it('shows the down arrow for a negative 24h change', () => {
    setTicker(tick(100, { changePercent: -1.5, isUp: false }));
    expect(el().querySelector('.change')?.getAttribute('data-sign')).toBe('down');
    expect(el().querySelector('.change')?.textContent).toContain('▼');
  });

  it('reflects watched state and emits the symbol on star click', () => {
    const emitted = jest.fn();
    fixture.componentInstance.toggleWatch.subscribe(emitted);
    const star = el().querySelector('.star') as HTMLButtonElement;
    expect(star.getAttribute('aria-pressed')).toBe('false');

    fixture.componentRef.setInput('watched', true);
    fixture.detectChanges();
    expect(star.getAttribute('aria-pressed')).toBe('true');

    star.click();
    expect(emitted).toHaveBeenCalledWith('BTCUSDT');
  });
  it('marks the selected card and emits the symbol when Chart is clicked', () => {
    const emitted = jest.fn();
    fixture.componentInstance.viewChart.subscribe(emitted);
    const view = el().querySelector('.view') as HTMLButtonElement;
    expect(view.getAttribute('aria-pressed')).toBe('false');

    fixture.componentRef.setInput('selected', true);
    fixture.detectChanges();
    expect(view.getAttribute('aria-pressed')).toBe('true');
    expect(card().getAttribute('data-selected')).toBe('true');

    view.click();
    expect(emitted).toHaveBeenCalledWith('BTCUSDT');
  });
});