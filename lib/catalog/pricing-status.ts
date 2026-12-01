export const unconfirmedPricingProductIds = new Set([
  "chemin-floral-blanc-1m",
  "chemin-floral-rouge-1m",
  "chemin-floral-rose-1m",
  "chemin-floral-nature-1m",
]);

export function pricingStatusFromDocumentedSources(productId: string) {
  return unconfirmedPricingProductIds.has(productId) ? "to_confirm" as const : "confirmed" as const;
}
