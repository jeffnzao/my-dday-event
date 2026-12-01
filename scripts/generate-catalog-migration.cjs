const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  module._compile(result.outputText, filename);
};

const root = path.join(__dirname, "..");
const { catalogProducts } = require(path.join(root, "lib", "catalog", "products.ts"));
const { productToDatabaseRow } = require(path.join(root, "lib", "catalog", "database.ts"));
const columns = [
  "id", "slug", "name", "category", "description", "price", "price_unit",
  "pricing_status", "display_price", "pricing_notes", "dimensions", "colors",
  "variants", "pack_contents", "pack_limit", "max_quantity", "image", "gallery",
  "availability", "is_featured", "is_active", "display_order",
];

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlValue(column, value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "object") return `${sqlString(JSON.stringify(value))}::jsonb`;
  return sqlString(value);
}

const rows = catalogProducts.map((product) => {
  const row = { ...productToDatabaseRow(product), availability: product.availability };
  return `  (${columns.map((column) => sqlValue(column, row[column])).join(", ")})`;
});
const updates = columns
  .filter((column) => column !== "id")
  .map((column) => `  ${column} = excluded.${column}`)
  .join(",\n");

const sql = `-- Generated from the complete client ODT source represented by lib/catalog/products.ts.
-- Additive reconciliation: inserts missing references and updates the documented 137 source records.
-- It does not delete or disable any unrelated product rows.
insert into public.products (${columns.join(", ")})
values
${rows.join(",\n")}
on conflict (id) do update set
${updates},
  updated_at = now();

update public.catalog_settings
set display_prices_publicly = false,
    updated_at = now()
where singleton = true;
`;

fs.writeFileSync(
  path.join(root, "supabase", "migrations", "202612010002_restore_catalog.sql"),
  sql,
  "utf8",
);
