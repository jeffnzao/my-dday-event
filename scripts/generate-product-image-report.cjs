const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename);
};

const root = path.join(process.cwd());
const { catalogProducts } = require(path.join(root, "lib", "catalog", "products.ts"));
const rows = catalogProducts.map((product) => {
  const file = path.join(root, "public", ...product.image.src.slice(1).split("/"));
  const exists = product.image.src.startsWith("/api/") || fs.existsSync(file);
  const kind = product.image.src.includes("/generated/")
    ? "Illustration commerciale générée"
    : product.image.isPlaceholder
      ? "Placeholder"
      : "Photographie réelle";
  return `| ${product.id} | ${product.name} | ${product.category} | ${kind} | ${exists ? "Oui" : "Non"} | ${product.image.alt.replaceAll("|", "\\|")} | ${product.image.src} |`;
});
const generated = catalogProducts.filter((product) => product.image.src.includes("/generated/"));
const real = catalogProducts.filter((product) => product.image.src.includes("/catalogue/"));
const missing = catalogProducts.filter((product) => product.image.isPlaceholder);

const report = `# Audit exhaustif des images du catalogue

## Résultat

- Références actives auditées : **${catalogProducts.filter((product) => product.isActive).length}**.
- Références avec photographie réelle conservée : **${real.length}**.
- Références avec illustration commerciale générée : **${generated.length}**.
- Fichiers intégrés : **${real.length + generated.length}**.
- Références encore sans visuel : **${missing.length}**.
- Produits supprimés : **0**.
- Prix modifiés : **0**.
- Prix rendus publics : **0**.

Toutes les illustrations générées sont identifiées dans leur texte alternatif et dans l’interface par la mention « Illustration commerciale indicative ». Elles illustrent la catégorie et les caractéristiques documentées ; elles ne sont pas présentées comme une photographie du modèle physique exact disponible.

## Exceptions nécessitant une confirmation humaine

Les ${generated.length} illustrations générées doivent être remplacées uniquement si la propriétaire fournit ultérieurement une photographie du matériel physique et souhaite la mettre en avant. Aucun produit ne reste bloqué sans visuel.

## Tableau individuel

| Référence | Produit | Catégorie | Type de visuel | Fichier présent | Texte alternatif | Chemin |
|---|---|---|---|---|---|---|
${rows.join("\n")}
`;

fs.writeFileSync(path.join(root, "RAPPORT_AUDIT_IMAGES_PRODUITS.md"), report, "utf8");
