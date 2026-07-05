import { describe, expect, it } from 'vitest';
import { KES_MULTIPLIER, LOCATION_UPDATE_INTERVAL_MS } from './index';

describe('constants', () => {
  it('uses 100 units per KES', () => {
    expect(KES_MULTIPLIER).toBe(100);
  });

  it('throttles location updates between 3-5 seconds', () => {
    expect(LOCATION_UPDATE_INTERVAL_MS).toBeGreaterThanOrEqual(3000);
    expect(LOCATION_UPDATE_INTERVAL_MS).toBeLessThanOrEqual(5000);
  });
});
