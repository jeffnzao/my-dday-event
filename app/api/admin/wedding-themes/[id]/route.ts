import { NextResponse, type NextRequest } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Modification invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Modification invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const [key, column, max] of [
    ["name", "name", 160],
    ["title", "title", 200],
    ["description", "description", 3000],
  ] as const) {
    if (input[key] !== undefined) {
      if (typeof input[key] !== "string") return NextResponse.json({ error: "Champ texte invalide." }, { status: 400 });
      update[column] = input[key].trim().slice(0, max);
    }
  }
  if (input.coverMediaId !== undefined) {
    if (input.coverMediaId !== null && typeof input.coverMediaId !== "string") return NextResponse.json({ error: "Image de couverture invalide." }, { status: 400 });
    update.cover_media_id = input.coverMediaId;
  }
  if (input.displayOrder !== undefined) {
    if (typeof input.displayOrder !== "number" || !Number.isInteger(input.displayOrder) || input.displayOrder < 0) return NextResponse.json({ error: "Ordre invalide." }, { status: 400 });
    update.display_order = input.displayOrder;
  }
  if (input.status !== undefined) {
    if (!["draft", "published", "archived"].includes(String(input.status))) return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
    update.status = input.status;
    if (input.status === "published") update.published_at = new Date().toISOString();
    if (input.status === "archived") update.archived_at = new Date().toISOString();
  }
  if (Object.keys(update).length === 1) return NextResponse.json({ error: "Aucune modification reçue." }, { status: 400 });
  const { data, error } = await adminClient.from("wedding_themes").update(update).eq("id", id).select("*, media_assets:cover_media_id(*)").single();
  if (error) return NextResponse.json({ error: "Le thème n’a pas pu être enregistré." }, { status: 503 });
  await adminClient.from("cms_audit_log").insert({ action: "update", entity_type: "wedding_theme", entity_id: id, details: update }).maybeSingle();
  return NextResponse.json({ theme: data });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { id } = await context.params;
  const { data: theme } = await adminClient.from("wedding_themes").select("id,name").eq("id", id).maybeSingle();
  if (!theme) return NextResponse.json({ error: "Thème introuvable." }, { status: 404 });
  const { error } = await adminClient.from("wedding_themes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Le thème n’a pas pu être supprimé." }, { status: 503 });
  await adminClient.from("cms_audit_log").insert({ action: "delete", entity_type: "wedding_theme", entity_id: id, details: { name: theme.name } }).maybeSingle();
  return NextResponse.json({ deleted: true });
}
