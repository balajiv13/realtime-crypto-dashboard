const priceFormatters = new Map<number, Intl.NumberFormat>();

function priceFormatter(digits: number): Intl.NumberFormat {
    let formatter = priceFormatters.get(digits);
    if (!formatter) {
        formatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
        });
        priceFormatters.set(digits, formatter);
    }
    return formatter;
}

const standardVolume = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactVolume = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });

/** Fixed decimals per magnitude so digits don't jitter between ticks. */
export function formatPrice(value: number): string {
    const abs = Math.abs(value);
    const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
    return priceFormatter(digits).format(value);
}

export function formatVolume(value: number, compact = false): string {
    return (compact ? compactVolume : standardVolume).format(value);
}

export function formatPercent(value: number): string {
    const rounded = Number(value.toFixed(2)); // avoids "-0.00"
    const sign = rounded > 0 ? '+' : '';
    return `${sign}${rounded.toFixed(2)}%`;
}