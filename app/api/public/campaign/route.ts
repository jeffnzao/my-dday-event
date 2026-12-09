import { NextResponse } from "next/server";
import { campaignIsCurrent, parseCampaign, validDestination } from "@/lib/cms/campaigns";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Campagne indisponible." }, { status: 503 });
  const now = new Date().toISOString();
  const { data, error } = await supabase.from("marketing_campaigns")
    .select("id,published_content,published_media_id")
    .eq("enabled", true)
    .not("published_content", "is", null)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("priority", { ascending: false })
    .order("id", { ascending: true })
    .limit(1);
  if (error) {
    console.error("Public campaign load failed:", error.message);
    return NextResponse.json({ error: "Campagne indisponible." }, { status: 503 });
  }
  const row = data?.[0];
  const content = row ? parseCampaign(row.published_content, true) : null;
  if (!row || !content || content.mediaId !== row.published_media_id || !campaignIsCurrent(content)) return NextResponse.json({ campaign: null }, { headers: { "Cache-Control": "no-store" } });
  let image: { src: string; alt: string } | null = null;
  if (row.published_media_id) {
    const { data: media, error: mediaError } = await supabase.from("media_assets").select("src,alt_text,title,status")
      .eq("id", row.published_media_id).eq("status", "published").maybeSingle();
    if (mediaError) return NextResponse.json({ error: "Image de campagne indisponible." }, { status: 503 });
    if (media && typeof media.src === "string" && validDestination(media.src)) {
      image = { src: media.src, alt: media.alt_text || media.title };
    }
  }
  if (content.format === "visual" && !image) return NextResponse.json({ error: "Image de campagne introuvable." }, { status: 503 });
  return NextResponse.json({ campaign: { id: row.id, content, image } }, { headers: { "Cache-Control": "no-store" } });
}
