export function formatPercentage(
  value: number,
  minimumFractionDigits = 0,
): string {
  if (Number.isNaN(value)) return "";

  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits,
    maximumFractionDigits: 2,
  }).format(value / 100);
}
