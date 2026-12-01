import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getOwnerSession } from "@/lib/supabase/owner";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function GET() {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { data, error } = await adminClient.from("media_assets").select("*").neq("status", "archived").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "La médiathèque n’a pas pu être chargée." }, { status: 503 });
  const ids = (data ?? []).map((item) => item.id);
  const usage = new Map<string, number>();
  if (ids.length) {
    const [collections, themes, items, galleries, products, legacyGalleries, legacyLinks, pages] = await Promise.all([
      adminClient.from("visual_collections").select("cover_media_id").in("cover_media_id", ids),
      adminClient.from("wedding_themes").select("cover_media_id").in("cover_media_id", ids),
      adminClient.from("collection_items").select("cover_media_id").in("cover_media_id", ids),
      adminClient.from("visual_gallery_media").select("media_id").in("media_id", ids),
      adminClient.from("products").select("id,image,gallery"),
      adminClient.from("galleries").select("cover_media_id").in("cover_media_id", ids),
      adminClient.from("gallery_media").select("media_id").in("media_id", ids),
      adminClient.from("site_pages").select("draft_content,published_content"),
    ]);
    if ([collections, themes, items, galleries, products, legacyGalleries, legacyLinks, pages].some((result) => result.error)) {
      return NextResponse.json({ error: "Les utilisations des médias n’ont pas pu être contrôlées." }, { status: 503 });
    }
    const count = (rows: Array<{ cover_media_id?: string | null; media_id?: string | null }> | null) => {
      for (const row of rows ?? []) {
        const id = row.cover_media_id ?? row.media_id;
        if (id) usage.set(id, (usage.get(id) ?? 0) + 1);
      }
    };
    count(collections.data);
    count(themes.data);
    count(items.data);
    count(galleries.data);
    count(legacyGalleries.data);
    count(legacyLinks.data);
    for (const product of products.data ?? []) {
      for (const asset of [product.image, ...(Array.isArray(product.gallery) ? product.gallery : [])]) {
        if (!asset || typeof asset !== "object" || typeof asset.src !== "string") continue;
        const id = asset.src.match(/^\/api\/public-media-assets\/([0-9a-f-]{36})$/i)?.[1];
        if (id && ids.includes(id)) usage.set(id, (usage.get(id) ?? 0) + 1);
      }
    }
    for (const page of pages.data ?? []) {
      const content = JSON.stringify([page.draft_content, page.published_content]);
      for (const id of ids) {
        if (content.includes(`/api/public-media-assets/${id}`)) {
          usage.set(id, (usage.get(id) ?? 0) + 1);
        }
      }
    }
  }
  return NextResponse.json({ media: (data ?? []).map((item) => ({ ...item, usage_count: usage.get(item.id) ?? 0 })) });
}

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });

  const contentType = request.headers.get("content-type") ?? "";
  let title = "";
  let description = "";
  let altText = "";
  let src = "";
  let mimeType: string | null = null;
  let byteSize: number | null = null;
  let storageBucket: string | null = null;
  let storageObjectPath: string | null = null;

  if (contentType.includes("multipart/form-data")) {
    let form: FormData;
    try { form = await request.formData(); } catch { return NextResponse.json({ error: "Fichier invalide." }, { status: 400 }); }
    const file = form.get("file");
    title = typeof form.get("title") === "string" ? String(form.get("title")).trim().slice(0, 160) : "";
    description = typeof form.get("description") === "string" ? String(form.get("description")).trim().slice(0, 2000) : "";
    altText = typeof form.get("altText") === "string" ? String(form.get("altText")).trim().slice(0, 250) : "";
    if (!(file instanceof File)) return NextResponse.json({ error: "Sélectionnez une photo." }, { status: 400 });
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) return NextResponse.json({ error: "Format image refusé." }, { status: 415 });
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "La photo dépasse 10 Mo." }, { status: 413 });

    const bucket = process.env.MDDAY_MEDIA_BUCKET || "my-dday-media";
    const storage = createSupabaseServiceClient();
    if (!storage) return NextResponse.json({ error: "Stockage média indisponible." }, { status: 503 });
    const extension = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
    const objectPath = `media/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
    const { error: uploadError } = await storage.storage.from(bucket).upload(objectPath, file, { contentType: file.type, upsert: false });
    if (uploadError) return NextResponse.json({ error: "Le téléversement a échoué. Vérifiez que le bucket existe." }, { status: 502 });
    storageBucket = bucket;
    storageObjectPath = objectPath;
    src = "";
    mimeType = file.type;
    byteSize = file.size;
  } else {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Données média invalides." }, { status: 400 }); }
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Données média invalides." }, { status: 400 });
    const input = body as Record<string, unknown>;
    title = typeof input.title === "string" ? input.title.trim().slice(0, 160) : "";
    description = typeof input.description === "string" ? input.description.trim().slice(0, 2000) : "";
    altText = typeof input.altText === "string" ? input.altText.trim().slice(0, 250) : "";
    src = typeof input.src === "string" ? input.src.trim().slice(0, 1000) : "";
    mimeType = typeof input.mimeType === "string" ? input.mimeType.slice(0, 100) : null;
    byteSize = typeof input.byteSize === "number" && Number.isFinite(input.byteSize) && input.byteSize >= 0 ? input.byteSize : null;
  }
  if (!title || (!src && !(storageBucket && storageObjectPath))) return NextResponse.json({ error: "Le titre et la source de l’image sont obligatoires." }, { status: 400 });
  if (src && !src.startsWith("/") && !src.startsWith("https://")) return NextResponse.json({ error: "La source doit être locale ou HTTPS." }, { status: 400 });
  const { data, error } = await adminClient.from("media_assets").insert({
    title,
    description,
    alt_text: altText,
    src,
    mime_type: mimeType,
    byte_size: byteSize,
    storage_bucket: storageBucket,
    storage_object_path: storageObjectPath,
    status: "published",
  }).select("*").single();
  if (error) {
    if (storageBucket && storageObjectPath) {
      await adminClient.storage.from(storageBucket).remove([storageObjectPath]);
    }
    return NextResponse.json({ error: "La photo n’a pas pu être enregistrée dans la médiathèque. Le fichier téléversé a été retiré." }, { status: 503 });
  }
  if (storageBucket && storageObjectPath) {
    const publicSrc = `/api/public-media-assets/${data.id}`;
    const { data: updated, error: updateError } = await adminClient
      .from("media_assets")
      .update({ src: publicSrc })
      .eq("id", data.id)
      .select("*")
      .single();
    if (updateError) {
      await Promise.all([
        adminClient.from("media_assets").delete().eq("id", data.id),
        adminClient.storage.from(storageBucket).remove([storageObjectPath]),
      ]);
      return NextResponse.json({ error: "Le lien public n’a pas pu être enregistré. Le téléversement a été annulé." }, { status: 503 });
    }
    await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "media_asset", entity_id: data.id, details: { title } }).maybeSingle();
    return NextResponse.json({ media: updated }, { status: 201 });
  }
  await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "media_asset", entity_id: data.id, details: { title } }).maybeSingle();
  return NextResponse.json({ media: data }, { status: 201 });
}
