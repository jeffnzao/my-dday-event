import { NextResponse, type NextRequest } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

function validate(input: Record<string, unknown>) {
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 160) : "";
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 200) : "";
  const description = typeof input.description === "string" ? input.description.trim().slice(0, 3000) : "";
  const complementaryText = typeof input.complementaryText === "string" ? input.complementaryText.trim().slice(0, 3000) : "";
  const category = typeof input.category === "string" ? input.category.trim().slice(0, 80) : null;
  const coverMediaId = typeof input.coverMediaId === "string" ? input.coverMediaId : null;
  const displayOrder = typeof input.displayOrder === "number" && Number.isInteger(input.displayOrder) && input.displayOrder >= 0 ? input.displayOrder : 0;
  const status = input.status === "published" ? "published" : input.status === "archived" ? "archived" : "draft";
  return name && title ? { name, title, description, complementary_text: complementaryText, category, cover_media_id: coverMediaId, display_order: displayOrder, status,
    published_at: status === "published" ? new Date().toISOString() : null,
    archived_at: status === "archived" ? new Date().toISOString() : null,
  } : null;
}

export async function GET() {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { data, error } = await adminClient
    .from("visual_collections")
    .select("*, media_assets:cover_media_id(*), collection_items(*, media_assets:cover_media_id(*))")
    .order("display_order")
    .order("name");
  if (error) return NextResponse.json({ error: "Les collections n’ont pas pu être chargées." }, { status: 503 });
  const entityIds = (data ?? []).flatMap((collection) => [
    collection.id,
    ...(collection.collection_items ?? []).map((item: { id: string }) => item.id),
  ]);
  let galleryLinks: Array<Record<string, unknown>> = [];
  if (entityIds.length) {
    const { data: links } = await adminClient
      .from("visual_gallery_media")
      .select("id,entity_type,entity_id,media_id,display_order,media_assets(*)")
      .in("entity_id", entityIds)
      .in("entity_type", ["collection", "collection_item"])
      .order("display_order");
    galleryLinks = links ?? [];
  }
  return NextResponse.json({
    collections: (data ?? []).map((collection) => ({
      ...collection,
      gallery_media: galleryLinks.filter(
        (link) => link.entity_type === "collection" && String(link.entity_id) === String(collection.id),
      ),
      collection_items: (collection.collection_items ?? []).map((item: { id: string }) => ({
        ...item,
        gallery_media: galleryLinks.filter(
          (link) => link.entity_type === "collection_item" && String(link.entity_id) === String(item.id),
        ),
      })),
    })),
  });
}

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Collection invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Collection invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const values = validate(input);
  if (!values) return NextResponse.json({ error: "Le nom et le titre sont obligatoires." }, { status: 400 });
  const slug = typeof input.slug === "string" && /^[a-z0-9-]{1,100}$/.test(input.slug)
    ? input.slug
    : slugify(values.name);
  if (!slug) return NextResponse.json({ error: "Le nom ne permet pas de créer un identifiant valide." }, { status: 400 });
  const { data, error } = await adminClient
    .from("visual_collections")
    .insert({ ...values, slug })
    .select("*, media_assets:cover_media_id(*), collection_items(*)")
    .single();
  if (error) return NextResponse.json({ error: "La collection n’a pas pu être créée." }, { status: 409 });
  await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "visual_collection", entity_id: data.id, details: { name: values.name } }).maybeSingle();
  return NextResponse.json({ collection: data }, { status: 201 });
}
