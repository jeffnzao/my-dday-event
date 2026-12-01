import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Thèmes indisponibles." }, { status: 503 });
  const { data, error } = await supabase
    .from("wedding_themes")
    .select("*, media_assets:cover_media_id(*)")
    .eq("status", "published")
    .order("display_order");
  if (error) return NextResponse.json({ error: "Les thèmes publiés n’ont pas pu être chargés." }, { status: 503 });
  const themeIds = (data ?? []).map((theme) => theme.id);
  let galleryLinks: Array<Record<string, unknown>> = [];
  if (themeIds.length) {
    const { data: links } = await supabase
      .from("visual_gallery_media")
      .select("id,entity_id,media_id,display_order,media_assets(*)")
      .eq("entity_type", "wedding_theme")
      .in("entity_id", themeIds)
      .order("display_order");
    galleryLinks = links ?? [];
  }
  const themes = (data ?? []).map((theme) => ({
    ...theme,
    gallery_media: galleryLinks.filter((link) => String(link.entity_id) === String(theme.id)),
  }));
  return NextResponse.json({ themes }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
