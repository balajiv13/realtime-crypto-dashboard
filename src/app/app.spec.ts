// src/app/app.spec.ts  (replace)
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideMockStore } from '@ngrx/store/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideMockStore({
          initialState: {
            preferences: { theme: 'light', compactNumbers: false },
            connection: { status: 'open', lastBatchAt: null },
          },
        }),
      ],
    }).compileComponents();
  });

  it('renders the header brand', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Pulse');
  });

  it('applies the stored theme to the document', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});