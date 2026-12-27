import { describe, expect, it } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { ConnectionBadge } from './connection-badge';

describe('ConnectionBadge', () => {
  it.each([
    ['connecting', 'Connecting'],
    ['open', 'Live'],
    ['closed', 'Offline'],
  ])('shows status "%s" as "%s"', (status, label) => {
    TestBed.configureTestingModule({
      providers: [provideMockStore({ initialState: { connection: { status, lastBatchAt: null } } })],
    });
    const fixture = TestBed.createComponent(ConnectionBadge);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.badge') as HTMLElement;
    expect(badge.textContent).toContain(label);
    expect(badge.getAttribute('data-status')).toBe(status);
  });
});