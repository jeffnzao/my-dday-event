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
  const [{ data: galleries }, { data: collections }, { data: themes }, { data: items }] = await Promise.all([
    adminClient.from("visual_gallery_media").select("id").eq("media_id", id),
    adminClient.from("visual_collections").select("id,name").eq("cover_media_id", id),
    adminClient.from("wedding_themes").select("id,name").eq("cover_media_id", id),
    adminClient.from("collection_items").select("id,title").eq("cover_media_id", id),
  ]);
  const references = [
    galleries?.length ? `${galleries.length} galerie(s)` : null,
    collections?.length ? `${collections.length} collection(s)` : null,
    themes?.length ? `${themes.length} thème(s) de mariage` : null,
    items?.length ? `${items.length} élément(s) de collection` : null,
  ].filter((value): value is string => Boolean(value));
  if (references.length) {
    return NextResponse.json({ error: "Suppression refusée : le média est encore utilisé.", references }, { status: 409 });
  }
  if (media.storage_bucket && media.storage_object_path) {
    const { error: storageError } = await adminClient.storage
      .from(media.storage_bucket)
      .remove([media.storage_object_path]);
    if (storageError) {
      return NextResponse.json({ error: "Le fichier n’a pas pu être retiré du stockage. Aucun référencement n’a été modifié." }, { status: 502 });
    }
  }
  const { error } = await adminClient.from("media_assets").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Le média n’a pas pu être retiré de la médiathèque." }, { status: 503 });
  await adminClient.from("cms_audit_log").insert({ action: "delete", entity_type: "media_asset", entity_id: id, details: { title: media.title } }).maybeSingle();
  return NextResponse.json({ deleted: true });
}
