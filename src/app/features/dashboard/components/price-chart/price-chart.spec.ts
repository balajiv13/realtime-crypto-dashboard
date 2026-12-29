import { describe, expect, it } from '@jest/globals';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PricePoint } from '../../utils/price-history';

const series = (count: number, start = 1_000_000): PricePoint[] =>
  Array.from({ length: count }, (_, i) => ({ t: start + i * 1000, p: 100 + Math.sin(i / 5) * 10 }));

import { PriceChart } from './price-chart';

describe('PriceChart', () => {
  let fixture: ComponentFixture<PriceChart>;
  const el = () => fixture.nativeElement as HTMLElement;
  const linePath = () => el().querySelector('path.line') as SVGPathElement;

  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const setup = async (data: PricePoint[]) => {
    fixture = TestBed.createComponent(PriceChart);
    fixture.componentRef.setInput('symbol', 'BTCUSDT');
    fixture.componentRef.setInput('data', data);
    await settle();
    await settle();
  };

  it('shows a waiting label and draws nothing with fewer than two points', async () => {
    await setup([{ t: 1, p: 1 }]);
    expect(el().querySelector('svg')?.getAttribute('aria-label')).toContain('waiting');
    expect(linePath().getAttribute('d')).toBeNull();
  });

  it('draws the line, area and both axes for real data', async () => {
    await setup(series(50));
    expect(linePath().getAttribute('d')).toMatch(/^M/);
    expect(el().querySelector('path.area')?.getAttribute('d')).toMatch(/^M/);
    expect(el().querySelectorAll('.x-axis .tick').length).toBeGreaterThan(0);
    expect(el().querySelectorAll('.y-axis .tick').length).toBeGreaterThan(0);
  });

  it('describes the visible range for assistive tech', async () => {
    await setup(series(50));
    expect(el().querySelector('svg')?.getAttribute('aria-label')).toMatch(/BTCUSDT price chart, from \$/);
  });

  it('narrows the window when 1m is chosen', async () => {
    await setup(series(400));
    expect(fixture.componentInstance['visible']()).toHaveLength(301);

    const buttons = el().querySelectorAll<HTMLButtonElement>('.windows button');
    buttons[0].click();
    await settle();

    expect(fixture.componentInstance['visible']()).toHaveLength(61);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('redraws when new points arrive', async () => {
    await setup(series(50));
    const before = linePath().getAttribute('d');

    fixture.componentRef.setInput('data', series(60));
    await settle();

    expect(linePath().getAttribute('d')).not.toBe(before);
  });

  it('shows a tooltip on pointer move and hides it on leave', async () => {
    await setup(series(50));
    const overlay = el().querySelector('rect.overlay') as SVGRectElement;

    overlay.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 20 }));
    fixture.detectChanges();
    expect(el().querySelector('.tooltip')).not.toBeNull();
    expect(el().querySelector('.tooltip')?.textContent).toContain('$');

    overlay.dispatchEvent(new MouseEvent('pointerleave'));
    fixture.detectChanges();
    expect(el().querySelector('.tooltip')).toBeNull();
  });

  it('follows its container size and disconnects on destroy', async () => {
    class FakeResizeObserver {
      static instances: FakeResizeObserver[] = [];
      disconnected = false;
      constructor(readonly callback: ResizeObserverCallback) {
        FakeResizeObserver.instances.push(this);
      }
      observe(): void { /* not needed */ }
      unobserve(): void { /* not needed */ }
      disconnect(): void {
        this.disconnected = true;
      }
    }

    const scope = globalThis as unknown as { ResizeObserver?: unknown };
    scope.ResizeObserver = FakeResizeObserver;
    try {
      await setup(series(50));
      const [observer] = FakeResizeObserver.instances;
      observer.callback(
        [{ contentRect: { width: 800 } } as ResizeObserverEntry],
        observer as unknown as ResizeObserver,
      );
      await settle();

      expect(el().querySelector('svg')?.getAttribute('width')).toBe('800');
      fixture.destroy();
      expect(observer.disconnected).toBe(true);
    } finally {
      delete scope.ResizeObserver;
    }
  });
});