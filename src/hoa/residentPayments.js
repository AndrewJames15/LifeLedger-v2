export function reservationFee(rate, percent, days = 1) {
  const rateInCentavos = Math.round(Number(rate) * 100);
  const basisPoints = Math.round(Number(percent) * 100);
  return Math.round(rateInCentavos * days * basisPoints / 10000) / 100;
}

export function residentChargeStatus(charge, today) {
  if (['paid', 'verified'].includes(charge.status)) return 'Paid';
  return charge.due_date && charge.due_date < today ? 'Overdue' : 'Unpaid';
}

export function formatPeso(amount) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount));
}
