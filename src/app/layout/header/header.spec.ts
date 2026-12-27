
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { PreferencesActions } from '../../state/preferences/preferences.actions';
import { Header } from './header';

describe('Header', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideMockStore({
          initialState: {
            preferences: { theme: 'light', compactNumbers: false },
            connection: { status: 'open', lastBatchAt: null },
          },
        }),
      ],
    });
  });

  it('renders the three nav links', () => {
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('nav a')).toHaveLength(3);
  });

  it('offers the opposite theme and dispatches it on click', () => {
    const dispatch = jest.spyOn(TestBed.inject(MockStore), 'dispatch');
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;
    expect(button.textContent).toContain('Switch to dark');
    button.click();

    expect(dispatch).toHaveBeenCalledWith(PreferencesActions.themeChanged({ theme: 'dark' }));
  });
});
