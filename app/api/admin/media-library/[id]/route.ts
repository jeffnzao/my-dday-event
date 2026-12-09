import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { id } = await context.params;
  const { data: media } = await adminClient.from("media_assets").select("id,title,storage_bucket,storage_object_path").eq("id", id).maybeSingle();
  if (!media) return NextResponse.json({ error: "Média introuvable." }, { status: 404 });
  const [galleries, collections, themes, items, products, legacyGalleries, legacyLinks, pages] = await Promise.all([
    adminClient.from("visual_gallery_media").select("id").eq("media_id", id),
    adminClient.from("visual_collections").select("id,name").eq("cover_media_id", id),
    adminClient.from("wedding_themes").select("id,name").eq("cover_media_id", id),
    adminClient.from("collection_items").select("id,title").eq("cover_media_id", id),
    adminClient.from("products").select("id,name,image,gallery"),
    adminClient.from("galleries").select("id,title").eq("cover_media_id", id),
    adminClient.from("gallery_media").select("gallery_id").eq("media_id", id),
    adminClient.from("site_pages").select("id,title,draft_content,published_content"),
  ]);
  if ([galleries, collections, themes, items, products, legacyGalleries, legacyLinks, pages].some((result) => result.error)) {
    return NextResponse.json({ error: "Les utilisations du média n’ont pas pu être contrôlées." }, { status: 503 });
  }
  const productUses = (products.data ?? []).filter((product) =>
    [product.image, ...(Array.isArray(product.gallery) ? product.gallery : [])].some(
      (image) => image && typeof image === "object" && image.src === `/api/public-media-assets/${id}`,
    ),
  );
  const pageUses = (pages.data ?? []).filter((page) =>
    JSON.stringify([page.draft_content, page.published_content]).includes(`/api/public-media-assets/${id}`),
  );
  const references = [
    galleries.data?.length ? `${galleries.data.length} galerie(s)` : null,
    collections.data?.length ? `${collections.data.length} collection(s)` : null,
    themes.data?.length ? `${themes.data.length} thème(s) de mariage` : null,
    items.data?.length ? `${items.data.length} élément(s) de collection` : null,
    legacyGalleries.data?.length ? `${legacyGalleries.data.length} galerie(s) historique(s)` : null,
    legacyLinks.data?.length ? `${legacyLinks.data.length} lien(s) de galerie historique(s)` : null,
    pageUses.length ? `${pageUses.length} page(s)` : null,
    productUses.length ? `${productUses.length} produit(s)` : null,
  ].filter((value): value is string => Boolean(value));
  if (references.length) {
    return NextResponse.json({ error: "Suppression refusée : le média est encore utilisé.", references }, { status: 409 });
  }
  const { error } = await adminClient.from("media_assets").delete().eq("id", id);
  if (error) {
    const referenced = error.code === "23503" || error.code === "23001";
    return NextResponse.json({
      error: referenced ? "Suppression refusée : le média est encore utilisé, notamment par une campagne." : "Le média n’a pas pu être retiré de la médiathèque.",
    }, { status: referenced ? 409 : 503 });
  }
  if (media.storage_bucket && media.storage_object_path) {
    const { error: storageError } = await adminClient.storage
      .from(media.storage_bucket)
      .remove([media.storage_object_path]);
    if (storageError) {
      return NextResponse.json({ error: "Le média n’est plus référencé, mais son fichier de stockage n’a pas pu être retiré. Signalez l’objet orphelin." }, { status: 502 });
    }
  }
  await adminClient.from("cms_audit_log").insert({ action: "delete", entity_type: "media_asset", entity_id: id, details: { title: media.title } }).maybeSingle();
  return NextResponse.json({ deleted: true });
}
