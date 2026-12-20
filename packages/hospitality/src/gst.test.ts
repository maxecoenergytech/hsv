import { describe, expect, it } from 'vitest';
import { calculateRestaurantGstPaise, calculateRoomGstPaise } from './gst';

describe('India GST Tariff Slabs', () => {
  it('applies 0% GST for room rate <= ₹1,000 (100000 paise)', () => {
    expect(calculateRoomGstPaise(100000)).toEqual({ gstBps: 0, gstPaise: 0 });
  });

  it('applies 12% GST for room rate <= ₹7,500 (750000 paise)', () => {
    expect(calculateRoomGstPaise(350000)).toEqual({ gstBps: 1200, gstPaise: 42000 });
  });

  it('applies 18% GST for room rate > ₹7,500', () => {
    expect(calculateRoomGstPaise(850000)).toEqual({ gstBps: 1800, gstPaise: 153000 });
  });

  it('applies 5% GST for restaurant services', () => {
    expect(calculateRestaurantGstPaise(19000, 5)).toBe(950);
  });
});
