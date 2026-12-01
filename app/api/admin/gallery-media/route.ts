import { NextResponse, type NextRequest } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

const entityTypes = new Set(["collection", "collection_item", "wedding_theme"]);

export async function PUT(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Galerie invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Galerie invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const entityType = typeof input.entityType === "string" ? input.entityType : "";
  const entityId = typeof input.entityId === "string" ? input.entityId : "";
  const mediaIds = Array.isArray(input.mediaIds) ? input.mediaIds.filter((id): id is string => typeof id === "string").slice(0, 100) : null;
  if (!entityTypes.has(entityType) || !/^[0-9a-f-]{36}$/i.test(entityId) || mediaIds === null) {
    return NextResponse.json({ error: "Entité ou liste de photos invalide." }, { status: 400 });
  }
  const uniqueMediaIds = [...new Set(mediaIds)];
  if (uniqueMediaIds.length) {
    const { data: assets, error: assetsError } = await adminClient
      .from("media_assets")
      .select("id")
      .in("id", uniqueMediaIds);
    if (assetsError || (assets?.length ?? 0) !== uniqueMediaIds.length) {
      return NextResponse.json({ error: "Une ou plusieurs photos ne sont plus disponibles." }, { status: 409 });
    }
  }
  const { error: deleteError } = await adminClient
    .from("visual_gallery_media")
    .delete()
    .eq("entity_type", entityType)
    .eq("entity_id", entityId);
  if (deleteError) return NextResponse.json({ error: "La galerie existante n’a pas pu être remplacée." }, { status: 503 });
  if (uniqueMediaIds.length) {
    const { error: insertError } = await adminClient
      .from("visual_gallery_media")
      .insert(uniqueMediaIds.map((mediaId, display_order) => ({
        entity_type: entityType,
        entity_id: entityId,
        media_id: mediaId,
        display_order,
      })));
    if (insertError) {
      return NextResponse.json({ error: "Les photos n’ont pas pu être associées. Aucun fichier original n’a été supprimé." }, { status: 409 });
    }
  }
  await adminClient.from("cms_audit_log").insert({
    action: "update_gallery",
    entity_type: entityType,
    entity_id: entityId,
    details: { count: uniqueMediaIds.length },
  }).maybeSingle();
  return NextResponse.json({ mediaIds: uniqueMediaIds });
}
