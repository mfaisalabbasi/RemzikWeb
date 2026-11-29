export function formatCurrency(
  amount: number | string | null | undefined,
  currency: string = "SAR",
): string {
  const numeric = Number(amount ?? 0);
  const safeAmount = Number.isFinite(numeric) ? numeric : 0;
  const code = (currency || "SAR").toUpperCase();
  return `${code} ${safeAmount.toLocaleString()}`;
}
