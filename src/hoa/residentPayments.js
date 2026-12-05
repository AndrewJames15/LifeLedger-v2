export function reservationFee(rate, percent, days = 1) {
  return facilityQuote(rate, percent, 'daily', days).fee;
}

export function residentChargeStatus(charge, today) {
  if (['paid', 'verified'].includes(charge.status)) return 'Paid';
  return charge.due_date && charge.due_date < today ? 'Overdue' : 'Unpaid';
}

export function formatPeso(amount) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount));
}

const RATE_UNITS = { hourly: 'hour', daily: 'day', event: 'event' };

export function facilityRateUnit(type) {
  return RATE_UNITS[type] || RATE_UNITS.daily;
}

export function facilityQuote(rate, percent, type = 'daily', days = 1, elapsedMilliseconds = 3600000) {
  const cents = BigInt(Math.round(Number(rate) * 100));
  const basisPoints = BigInt(Math.round(Number(percent) * 100));
  // Round the rental price to centavos before applying the fee, as at checkout.
  const subtotal = type === 'hourly' ? (cents * BigInt(elapsedMilliseconds) + 1800000n) / 3600000n
    : cents * BigInt(type === 'event' ? 1 : days);
  return {
    total: Number(subtotal) / 100,
    fee: Number((subtotal * basisPoints + 5000n) / 10000n) / 100,
  };
}
