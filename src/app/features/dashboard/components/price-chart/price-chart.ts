import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation,
  afterNextRender, computed, effect, inject, input, signal, viewChild,
} from '@angular/core';
import {
  area, axisBottom, axisRight, bisector, curveMonotoneX, line, max, min,
  scaleLinear, scaleTime, select, timeFormat,
  type ScaleLinear, type ScaleTime, type Selection,
} from 'd3';
import { formatPrice } from '../../../../shared/utils/format';
import { PricePoint, sliceWindow } from '../../utils/price-history';

const HEIGHT = 320;
const MARGIN = { top: 12, right: 84, bottom: 24, left: 8 };
const MIN_WIDTH = 320;
const formatClock = timeFormat('%H:%M:%S');
const nearestIndex = bisector<PricePoint, number>((d) => d.t).center;

export const CHART_WINDOWS = [
  { label: '1m', ms: 60_000 },
  { label: '5m', ms: 300_000 },
] as const;

type Layer<E extends SVGElement> = Selection<E, unknown, null, undefined>;

interface ChartLayers {
  svg: Layer<SVGSVGElement>;
  areaPath: Layer<SVGPathElement>;
  linePath: Layer<SVGPathElement>;
  xAxis: Layer<SVGGElement>;
  yAxis: Layer<SVGGElement>;
  crosshair: Layer<SVGGElement>;
  overlay: Layer<SVGRectElement>;
}

interface Geometry {
  points: PricePoint[];
  x: ScaleTime<number, number>;
  y: ScaleLinear<number, number>;
  innerH: number;
  width: number;
}

interface HoverState {
  left: number;
  top: number;
  point: PricePoint;
}

@Component({
  selector: 'app-price-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // D3 creates SVG nodes without Angular's _ngcontent attributes, so emulated
  // encapsulation would not style them. Styles are namespaced under .price-chart instead.
  encapsulation: ViewEncapsulation.None,
  imports: [],
  templateUrl: './price-chart.html',
  styleUrl: './price-chart.scss',
})
export class PriceChart {
  readonly symbol = input.required<string>();
  readonly data = input.required<PricePoint[]>();

  protected readonly windows = CHART_WINDOWS;
  protected readonly windowMs = signal<number>(300_000);
  protected readonly hover = signal<HoverState | null>(null);
  protected readonly fmtPrice = formatPrice;
  protected readonly fmtTime = (t: number): string => formatClock(new Date(t));

  protected readonly visible = computed(() => sliceWindow(this.data(), this.windowMs()));
  protected readonly summary = computed(() => {
    const points = this.visible();
    if (points.length < 2) return `${this.symbol()} price chart, waiting for data`;
    const first = points[0].p;
    const last = points[points.length - 1].p;
    return `${this.symbol()} price chart, from ${formatPrice(first)} to ${formatPrice(last)} over the selected window`;
  });

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private readonly svgRef = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly width = signal(640);
  private readonly ready = signal(false);

  private layers?: ChartLayers;
  private geometry?: Geometry;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const host = this.host().nativeElement;
      this.width.set(Math.max(host.clientWidth, MIN_WIDTH));
      this.layers = this.createLayers();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(([entry]) =>
          this.width.set(Math.max(Math.floor(entry.contentRect.width), MIN_WIDTH)),
        );
        observer.observe(host);
        destroyRef.onDestroy(() => observer.disconnect());
      }
      this.ready.set(true);
    });

    effect(() => {
      if (!this.ready()) return;
      this.render(this.visible(), this.width());
    });
  }

  /** Build the static SVG structure once. */
  private createLayers(): ChartLayers {
    const svg = select(this.svgRef().nativeElement).attr('height', HEIGHT);
    const plot = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    const areaPath = plot.append('path').attr('class', 'area');
    const linePath = plot.append('path').attr('class', 'line');
    const xAxis = plot.append('g').attr('class', 'axis x-axis');
    const yAxis = plot.append('g').attr('class', 'axis y-axis');

    const crosshair = plot.append('g').attr('class', 'crosshair').style('display', 'none');
    crosshair.append('line').attr('class', 'crosshair-line');
    crosshair.append('circle').attr('class', 'crosshair-dot').attr('r', 4);

    const overlay = plot
      .append('rect')
      .attr('class', 'overlay')
      .attr('fill', 'transparent')
      .on('pointermove', (event: PointerEvent) => this.onMove(event))
      .on('pointerleave', () => this.onLeave());

    return { svg, areaPath, linePath, xAxis, yAxis, crosshair, overlay };
  }

  /** Update scales, paths and axes from the current data. */
  // private render(points: PricePoint[], width: number): void {
  //   const layers = this.layers;
  //   if (!layers) return;

  //   const innerW = width - MARGIN.left - MARGIN.right;
  //   const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

  //   layers.svg.attr('width', width).attr('viewBox', `0 0 ${width} ${HEIGHT}`);
  //   layers.overlay.attr('width', innerW).attr('height', innerH);

  //   if (points.length < 2) {
  //     this.geometry = undefined;
  //     this.onLeave();
  //     layers.linePath.attr('d', null);
  //     layers.areaPath.attr('d', null);
  //     layers.xAxis.selectAll('*').remove();
  //     layers.yAxis.selectAll('*').remove();
  //     return;
  //   }

  //   const lo = min(points, (d) => d.p) ?? 0;
  //   const hi = max(points, (d) => d.p) ?? 0;
  //   const pad = (hi - lo) * 0.1 || hi * 0.001 || 1;

  //   const x = scaleTime()
  //     .domain([points[0].t, points[points.length - 1].t])
  //     .range([0, innerW]);
  //   const y = scaleLinear()
  //     .domain([lo - pad, hi + pad])
  //     .nice()
  //     .range([innerH, 0]);

  //   const lineGen = line<PricePoint>().x((d) => x(d.t)).y((d) => y(d.p)).curve(curveMonotoneX);
  //   const areaGen = area<PricePoint>().x((d) => x(d.t)).y0(innerH).y1((d) => y(d.p)).curve(curveMonotoneX);

  //   layers.linePath.attr('d', lineGen(points));
  //   layers.areaPath.attr('d', areaGen(points));

  //   layers.xAxis
  //     .attr('transform', `translate(0,${innerH})`)
  //     .call(axisBottom(x).ticks(Math.max(2, Math.floor(innerW / 110))).tickFormat(formatClock));
  //   layers.yAxis
  //     .attr('transform', `translate(${innerW},0)`)
  //     .call(axisRight(y).ticks(5).tickFormat((d) => formatPrice(d.valueOf())));

  //   this.geometry = { points, x, y, innerH, width };
  // }

  /** Update scales, paths and axes from the current data. */
  private render(points: PricePoint[], width: number): void {
    const layers = this.layers;
    if (!layers) return;

    const innerW = width - MARGIN.left - MARGIN.right;
    const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;

    layers.svg.attr('width', width).attr('viewBox', `0 0 ${width} ${HEIGHT}`);
    layers.overlay.attr('width', innerW).attr('height', innerH);

    if (points.length < 2) {
      this.geometry = undefined;
      this.onLeave();
      layers.linePath.attr('d', null);
      layers.areaPath.attr('d', null);
      layers.xAxis.selectAll('*').remove();
      layers.yAxis.selectAll('*').remove();
      return;
    }

    const lo = min(points, (d) => d.p) ?? 0;
    const hi = max(points, (d) => d.p) ?? 0;
    const pad = (hi - lo) * 0.1 || hi * 0.001 || 1;

    const x = scaleTime()
      .domain([points[0].t, points[points.length - 1].t])
      .range([0, innerW]);

    const y = scaleLinear()
      .domain([lo - pad, hi + pad])
      .nice()
      .range([innerH, 0]);

    const lineGen = line<PricePoint>()
      .x((d) => x(d.t))
      .y((d) => y(d.p))
      .curve(curveMonotoneX);

    const areaGen = area<PricePoint>()
      .x((d) => x(d.t))
      .y0(innerH)
      .y1((d) => y(d.p))
      .curve(curveMonotoneX);

    layers.linePath.attr('d', lineGen(points));
    layers.areaPath.attr('d', areaGen(points));

    const xAxis = axisBottom(x)
      .ticks(Math.max(2, Math.floor(innerW / 110)))
      .tickFormat((value) => formatClock(value as Date));

    const yAxis = axisRight(y)
      .ticks(5)
      .tickFormat((value) => formatPrice(value.valueOf()));

    layers.xAxis
      .attr('transform', `translate(0,${innerH})`)
      .call((selection) => xAxis(selection));

    layers.yAxis
      .attr('transform', `translate(${innerW},0)`)
      .call((selection) => yAxis(selection));

    this.geometry = { points, x, y, innerH, width };
  }

  private onMove(event: PointerEvent): void {
    const layers = this.layers;
    const geo = this.geometry;
    if (!layers || !geo) return;

    const rect = (event.currentTarget as Element).getBoundingClientRect();
    const index = nearestIndex(geo.points, geo.x.invert(event.clientX - rect.left).getTime());
    const point = geo.points[index];
    if (!point) return;

    const px = geo.x(point.t);
    const py = geo.y(point.p);

    layers.crosshair.style('display', null);
    layers.crosshair.select('.crosshair-line').attr('x1', px).attr('x2', px).attr('y1', 0).attr('y2', geo.innerH);
    layers.crosshair.select('.crosshair-dot').attr('cx', px).attr('cy', py);

    this.hover.set({
      left: Math.min(Math.max(px + MARGIN.left, 60), geo.width - MARGIN.right - 60),
      top: py + MARGIN.top,
      point,
    });
  }

  private onLeave(): void {
    this.layers?.crosshair.style('display', 'none');
    this.hover.set(null);
  }
}