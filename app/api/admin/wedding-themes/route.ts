import { NextResponse, type NextRequest } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

export async function GET() {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { data, error } = await adminClient
    .from("wedding_themes")
    .select("*, media_assets:cover_media_id(*)")
    .order("display_order");
  if (error) return NextResponse.json({ error: "Les thèmes de mariage n’ont pas pu être chargés." }, { status: 503 });
  const themeIds = (data ?? []).map((theme) => theme.id);
  let galleryLinks: Array<Record<string, unknown>> = [];
  if (themeIds.length) {
    const { data: links } = await adminClient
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
  return NextResponse.json({ themes });
}

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Thème invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Thème invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 160) : "";
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 200) : name;
  const description = typeof input.description === "string" ? input.description.trim().slice(0, 3000) : "";
  const coverMediaId = typeof input.coverMediaId === "string" ? input.coverMediaId : null;
  const displayOrder = typeof input.displayOrder === "number" && Number.isInteger(input.displayOrder) && input.displayOrder >= 0 ? input.displayOrder : 0;
  const status = input.status === "published" ? "published" : input.status === "archived" ? "archived" : "draft";
  if (!name) return NextResponse.json({ error: "Le nom du thème est obligatoire." }, { status: 400 });
  const slug = typeof input.slug === "string" && /^[a-z0-9-]{1,100}$/.test(input.slug) ? input.slug : slugify(name);
  const { data: theme, error } = await adminClient
    .from("wedding_themes")
    .insert({
      slug,
      name,
      title,
      description,
      cover_media_id: coverMediaId,
      display_order: displayOrder,
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
      archived_at: status === "archived" ? new Date().toISOString() : null,
    })
    .select("*, media_assets:cover_media_id(*)")
    .single();
  if (error) return NextResponse.json({ error: "Le thème n’a pas pu être créé." }, { status: 409 });
  const mediaIds = Array.isArray(input.mediaIds) ? input.mediaIds.filter((id): id is string => typeof id === "string").slice(0, 100) : [];
  if (mediaIds.length) {
    const { error: galleryError } = await adminClient.from("visual_gallery_media").insert(
      mediaIds.map((mediaId, display_order) => ({
        entity_type: "wedding_theme",
        entity_id: theme.id,
        media_id: mediaId,
        display_order,
      })),
    );
    if (galleryError) {
      await adminClient.from("wedding_themes").delete().eq("id", theme.id);
      return NextResponse.json({ error: "Les photos n’ont pas pu être associées au thème." }, { status: 409 });
    }
  }
  await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "wedding_theme", entity_id: theme.id, details: { name } }).maybeSingle();
  return NextResponse.json({ theme }, { status: 201 });
}
