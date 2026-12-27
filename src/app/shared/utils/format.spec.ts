import { describe, expect, it } from '@jest/globals';
import { formatPercent, formatPrice, formatVolume } from './format';

describe('formatPrice', () => {
    it('uses fewer decimals for larger prices', () => {
        expect(formatPrice(65000.5)).toBe('$65,000.50');
        expect(formatPrice(3.5)).toBe('$3.5000');
        expect(formatPrice(0.00001234)).toBe('$0.000012');
    });
});

describe('formatVolume', () => {
    it('formats standard and compact', () => {
        expect(formatVolume(1234567)).toBe('1,234,567');
        expect(formatVolume(1234567, true)).toBe('1.23M');
    });
});

describe('formatPercent', () => {
    it('signs positives and never shows -0.00', () => {
        expect(formatPercent(2.5)).toBe('+2.50%');
        expect(formatPercent(-1.234)).toBe('-1.23%');
        expect(formatPercent(0)).toBe('0.00%');
        expect(formatPercent(-0.001)).toBe('0.00%');
    });
});