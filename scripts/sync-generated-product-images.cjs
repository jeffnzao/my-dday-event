const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@supabase/supabase-js");

require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename);
};

loadEnvConfig(process.cwd());
const { catalogProducts } = require(path.join(process.cwd(), "lib", "catalog", "products.ts"));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Configuration serveur Supabase requise.");
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function run() {
  const generated = catalogProducts.filter((product) => product.image.src.includes("/products/generated/"));
  let updated = 0;
  for (const product of generated) {
    const { data: current, error: readError } = await supabase
      .from("products")
      .select("id,image")
      .eq("id", product.id)
      .maybeSingle();
    if (readError) throw readError;
    if (!current) throw new Error(`Produit introuvable : ${product.id}`);
    if (!current.image?.isPlaceholder && !String(current.image?.src ?? "").endsWith(".svg")) continue;
    const { error } = await supabase.from("products").update({
      image: product.image,
      gallery: product.gallery,
      updated_at: new Date().toISOString(),
    }).eq("id", product.id);
    if (error) throw error;
    updated += 1;
  }
  console.log(JSON.stringify({ generatedCandidates: generated.length, updated }));
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
