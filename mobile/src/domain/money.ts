/** Shows an amount in whole rupees: 17550 becomes "Rs 17,550". */
export function formatRupees(amount: number): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${rounded < 0 ? '-' : ''}Rs ${digits}`;
}

/** For small places such as a chart: 83500 becomes "84k", 9200 becomes "9.2k". */
export function shortAmount(amount: number): string {
  if (amount < 1000) return String(Math.round(amount));
  if (amount < 999_500) return `${Number((amount / 1000).toFixed(amount < 9950 ? 1 : 0))}k`;
  return `${Number((amount / 1_000_000).toFixed(1))}M`;
}
