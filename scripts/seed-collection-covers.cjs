const path = require("node:path");
const fs = require("node:fs");
const ts = require("typescript");
const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@supabase/supabase-js");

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

loadEnvConfig(process.cwd());
const { catalogCategories } = require(path.join(process.cwd(), "lib", "catalog", "categories.ts"));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) throw new Error("SUPABASE service configuration is required.");
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function run() {
  let createdCollections = 0;
  let createdMedia = 0;
  for (const category of catalogCategories) {
    const src = `/images/collections/${category.id}.webp`;
    const { data: existingMedia, error: mediaError } = await supabase
      .from("media_assets")
      .select("id")
      .eq("src", src)
      .maybeSingle();
    if (mediaError) throw mediaError;
    let mediaId = existingMedia?.id;
    if (!mediaId) {
      const { data, error } = await supabase.from("media_assets").insert({
        title: `Couverture — ${category.shortName}`,
        description: "Photographie de collection générée pour MY DDAY EVENT.",
        alt_text: `Mise en scène élégante pour la collection ${category.shortName}`,
        src,
        mime_type: "image/webp",
        byte_size: fs.statSync(path.join(process.cwd(), "public", ...src.slice(1).split("/"))).size,
        status: "published",
      }).select("id").single();
      if (error) throw error;
      mediaId = data.id;
      createdMedia += 1;
    }

    const { data: collection, error: collectionError } = await supabase
      .from("visual_collections")
      .select("id,cover_media_id")
      .eq("slug", category.slug)
      .maybeSingle();
    if (collectionError) throw collectionError;
    if (collection) {
      if (!collection.cover_media_id) {
        const { error } = await supabase.from("visual_collections")
          .update({ cover_media_id: mediaId, updated_at: new Date().toISOString() })
          .eq("id", collection.id);
        if (error) throw error;
      }
      continue;
    }
    const { error } = await supabase.from("visual_collections").insert({
      slug: category.slug,
      name: category.shortName,
      title: category.name,
      description: category.description,
      complementary_text: "Explorez les références disponibles et composez votre décor.",
      cover_media_id: mediaId,
      category: category.id,
      display_order: category.displayOrder,
      status: "published",
      published_at: new Date().toISOString(),
    });
    if (error) throw error;
    createdCollections += 1;
  }
  console.log(JSON.stringify({ audited: catalogCategories.length, createdCollections, createdMedia }));
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
