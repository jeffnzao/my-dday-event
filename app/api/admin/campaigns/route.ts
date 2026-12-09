import { NextResponse, type NextRequest } from "next/server";
import { parseCampaign, validDestination } from "@/lib/cms/campaigns";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function GET() {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { data, error } = await adminClient.from("marketing_campaigns").select("*").order("updated_at", { ascending: false });
  if (error) {
    console.error("Campaign load failed:", error.message);
    return NextResponse.json({ error: "Les campagnes ne sont pas disponibles. Vérifiez la migration." }, { status: 503 });
  }
  return NextResponse.json({ campaigns: data }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Origine de la demande refusée." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Campagne invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Campagne invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  if (input.action !== "save" && input.action !== "publish" && input.action !== "disable") return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  const id = input.id;
  if (id !== null && (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });
  if (input.action === "disable") {
    if (!id) return NextResponse.json({ error: "Campagne introuvable." }, { status: 400 });
    const { data, error } = await adminClient.from("marketing_campaigns").update({ enabled: false, updated_at: new Date().toISOString() }).eq("id", id).select("*").maybeSingle();
    if (error || !data) return NextResponse.json({ error: "La campagne n’a pas pu être désactivée." }, { status: error ? 503 : 404 });
    return NextResponse.json({ campaign: data });
  }
  const content = parseCampaign(input.content, input.action === "publish");
  if (!content) return NextResponse.json({ error: "Vérifiez les champs, les dates, l’adresse HTTPS et l’image du format visuel." }, { status: 400 });
  if (content.mediaId) {
    const { data: media, error } = await adminClient.from("media_assets").select("id,status,mime_type,src").eq("id", content.mediaId).maybeSingle();
    if (error) return NextResponse.json({ error: "La photo ne peut pas être vérifiée." }, { status: 503 });
    if (!media || media.status !== "published" || typeof media.src !== "string" ||
      !validDestination(media.src) || (media.mime_type && !String(media.mime_type).startsWith("image/"))) {
      return NextResponse.json({ error: "Choisissez une image publiée et accessible de la médiathèque." }, { status: 400 });
    }
  }
  const now = new Date().toISOString();
  const update = {
    draft_content: content,
    draft_media_id: content.mediaId,
    updated_at: now,
    ...(input.action === "publish" ? {
      published_content: content, published_media_id: content.mediaId, enabled: content.enabled,
      starts_at: content.startsAt, ends_at: content.endsAt, priority: content.priority,
    } : {}),
  };
  const query = id
    ? adminClient.from("marketing_campaigns").update(update).eq("id", id)
    : adminClient.from("marketing_campaigns").insert(update);
  const { data, error } = await query.select("*").maybeSingle();
  if (error || !data) {
    console.error("Campaign save failed:", error?.message ?? "not found");
    return NextResponse.json({ error: "La campagne n’a pas pu être enregistrée." }, { status: error ? 503 : 404 });
  }
  return NextResponse.json({ campaign: data });
}
