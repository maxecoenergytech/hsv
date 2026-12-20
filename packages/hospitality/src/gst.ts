/**
 * India GST Tariff Slabs (in integer paise):
 * - <= ₹1,000 (100000 paise): 0%
 * - <= ₹7,500 (750000 paise): 12%
 * - > ₹7,500: 18%
 */
export function calculateRoomGstPaise(ratePaise: number): { gstBps: number; gstPaise: number } {
  if (ratePaise <= 100000) return { gstBps: 0, gstPaise: 0 };
  if (ratePaise <= 750000) return { gstBps: 1200, gstPaise: Math.round((ratePaise * 1200) / 10000) };
  return { gstBps: 1800, gstPaise: Math.round((ratePaise * 1800) / 10000) };
}

export function calculateRestaurantGstPaise(amountPaise: number, gstPercent = 5): number {
  return Math.round((amountPaise * gstPercent) / 100);
}
