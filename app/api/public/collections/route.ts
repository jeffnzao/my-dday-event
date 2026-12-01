import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Collections indisponibles." }, { status: 503 });
  const { data, error } = await supabase
    .from("visual_collections")
    .select("*, media_assets:cover_media_id(*), collection_items(*, media_assets:cover_media_id(*))")
    .eq("status", "published")
    .order("display_order");
  if (error) return NextResponse.json({ error: "Les collections publiées n’ont pas pu être chargées." }, { status: 503 });
  const publishedCollections = (data ?? []).filter((collection) => collection.status === "published");
  const entityIds = publishedCollections.flatMap((collection) => [
    collection.id,
    ...(collection.collection_items ?? [])
      .filter((item: { status: string }) => item.status === "published")
      .map((item: { id: string }) => item.id),
  ]);
  let galleryLinks: Array<Record<string, unknown>> = [];
  if (entityIds.length) {
    const { data: links } = await supabase
      .from("visual_gallery_media")
      .select("id,entity_type,entity_id,media_id,display_order,media_assets(*)")
      .in("entity_id", entityIds)
      .in("entity_type", ["collection", "collection_item"])
      .order("display_order");
    galleryLinks = links ?? [];
  }
  return NextResponse.json({
    collections: publishedCollections.map((collection) => ({
      ...collection,
      gallery_media: galleryLinks.filter(
        (link) => link.entity_type === "collection" && String(link.entity_id) === String(collection.id),
      ),
      collection_items: (collection.collection_items ?? [])
        .filter((item: { status: string }) => item.status === "published")
        .map((item: { id: string }) => ({
          ...item,
          gallery_media: galleryLinks.filter(
            (link) => link.entity_type === "collection_item" && String(link.entity_id) === String(item.id),
          ),
        })),
    })),
  }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
