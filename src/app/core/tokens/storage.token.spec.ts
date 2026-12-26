// src/app/core/tokens/storage.token.spec.ts
import { describe, expect, it } from '@jest/globals';
import { TestBed } from '@angular/core/testing';
import { APP_STORAGE } from './storage.token';

describe('APP_STORAGE', () => {
  it('defaults to window.localStorage', () => {
    expect(TestBed.inject(APP_STORAGE)).toBe(localStorage);
  });
});