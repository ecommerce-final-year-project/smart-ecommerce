export function formatPrice(price?: number | null): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return "Fiyat bilgisi yok";
  }

  return `${new Intl.NumberFormat("tr-TR", {
    maximumFractionDigits: 0,
  }).format(price)} TL`;
}

export function formatScore(score?: number | null): string | null {
  if (score === null || score === undefined || Number.isNaN(score)) {
    return null;
  }

  return Number.isInteger(score) ? `${score}` : score.toFixed(1);
}

export function buildProductPath(id: string): string {
  return `/product/${id}`;
}
