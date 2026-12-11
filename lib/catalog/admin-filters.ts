import type { CatalogProduct } from "./types";

export type ProductStatusFilter = "all" | "active" | "inactive";

export type ProductAdminFilters = {
  search: string;
  category: string;
  status: ProductStatusFilter;
};

export function filterAdminProducts(products: CatalogProduct[], filters: ProductAdminFilters) {
  const searchTerm = filters.search.trim().toLocaleLowerCase("fr");
  return products.filter((product) => {
    const matchesSearch = !searchTerm ||
      `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase("fr").includes(searchTerm);
    const matchesCategory = filters.category === "all" || product.category === filters.category;
    const matchesStatus = filters.status === "all" ||
      (filters.status === "active" ? product.isActive : !product.isActive);
    return matchesSearch && matchesCategory && matchesStatus;
  });
}
