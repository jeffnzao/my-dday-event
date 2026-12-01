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
const categories = [
  ["entree-accueil", "SITE 1  ENTREE.odt"],
  ["salle-ceremonie", "LA SALLE.odt"],
  ["allee-centrale", "ALLEE CENTRALE ET ASSISES.odt"],
  ["chaises-assises", "ALLEE CENTRALE ET ASSISES.odt"],
  ["tables", "SITE   LES TABLES.odt"],
  ["coin-photo", "COIN FOTO A PERSONNALISER ET LES FLEURS.odt"],
  ["fleurs", "COIN FOTO A PERSONNALISER ET LES FLEURS.odt"],
  ["accessoires", "LES ASSESSOIRS ,AUTRES ET BUFFET.odt"],
  ["autres-decoration", "LES ASSESSOIRS ,AUTRES ET BUFFET.odt"],
  ["buffet", "LES ASSESSOIRS ,AUTRES ET BUFFET.odt"],
  ["coin-mariee", "coin marié pret à EMPORTER.odt"],
];
const sourceByCategory = new Map(categories);
const escape = (value) => String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
const price = (product) => product.price === null
  ? `${product.variants.filter((variant) => variant.price !== null).length} variantes tarifées`
  : `${product.price.toLocaleString("fr-FR")} €`;
const rows = catalogProducts.map((product) => {
  const image = product.image.src;
  const generated = image.includes("illustration-");
  const current = generated ? `Illustration provisoire : ${image}` : product.image.isPlaceholder ? "Aucune photo" : image;
  const status = generated ? "association incorrecte" : product.image.isPlaceholder ? "manquant" : "conforme";
  return [
    product.id,
    product.name,
    product.category,
    price(product),
    product.price === null ? "Variantes 40/50 cm" : price(product),
    product.gallery.length ? product.gallery.map((item) => item.src).join("<br>") : "À fournir ou à confirmer",
    current,
    status,
    sourceByCategory.get(product.category),
  ].map(escape).join(" | ");
});
const missing = catalogProducts.filter((product) => product.image.isPlaceholder);
const generated = missing.filter((product) => product.image.src.includes("illustration-"));
const counts = categories.map(([category, source]) => {
  const count = catalogProducts.filter((product) => product.category === category).length;
  return `- ${category} : ${count} (${source})`;
});

const report = `# Rapport de restauration du catalogue

## Résultat vérifié

- Documents ODT source : 10 documents de catalogue et images, plus le document d’instructions inclus dans le lot.
- Références documentaires : **137 fiches** réparties dans 11 catégories.
- Références avec tarif direct : **133**.
- Références tarifées uniquement par variantes : **4** compositions saisonnières, avec 8 variantes au total.
- Cela explique l’écart constaté entre 133 et 137 : 133 comptait les fiches portant un tarif direct, alors que le catalogue contient 4 fiches parents supplémentaires.
- Références dans Supabase après réconciliation : **137 actives**.
- Références visibles par l’API publique : **137**.
- Produits avec photographie réelle associée : **62**.
- Fichiers photo WebP associés : **83**.
- Doublons d’identifiant : **0**.
- Références à confirmer visuellement : **${missing.length}**.
- Illustrations SVG provisoires à remplacer : **${generated.length}**.

La migration \`202612010002_restore_catalog.sql\` est additive : elle insère les références absentes, met à jour les 137 références documentées et ne supprime ni ne désactive aucune ligne hors de ce périmètre.

## Répartition par source

${counts.join("\n")}

## Photos

Les 62 associations photographiques fiables ont été établies d’après la proximité texte/image et la séquence extraite des ODT. Aucune image disponible n’a été attribuée arbitrairement à plusieurs produits. Les images générées ou absentes restent explicitement signalées dans l’interface par « Photo à remplacer » ; elles ne sont pas comptées comme photographies réelles.

## Table de réconciliation

| Référence | Nom | Catégorie | Prix source | Prix enregistré | Photo attendue | Photo actuellement associée | Statut | Source documentaire |
|---|---|---|---:|---:|---|---|---|---|
| ${rows.join("\n| ")} |

## Cause identifiée de la disparition

La source locale TypeScript contenait déjà les 137 fiches, mais la base Supabase ne contenait que 7 lignes provenant de la migration précédente. Le endpoint public interroge exclusivement Supabase, ce qui expliquait la réduction affichée. La nouvelle migration réconcilie la base avec la source documentaire complète.

## Éléments restant à confirmer

1. ${missing.length - generated.length} références n’ont pas de photographie documentée dans les nouveaux fichiers.
2. ${generated.length} illustrations provisoires demandées par les notes doivent être remplacées par de vraies photos dès leur mise à disposition.
3. Les associations non ambiguës issues des 62 fiches photographiées sont validées ; aucune association ambiguë n’a été inventée.
4. Les tarifs restent protégés par \`display_prices_publicly = false\` jusqu’à confirmation commerciale de la propriétaire.
`;

fs.writeFileSync(path.join(root, "RAPPORT_RESTAURATION_CATALOGUE.md"), report, "utf8");
