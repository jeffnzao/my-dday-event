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
  if (input.title !== undefined) {
    if (typeof input.title !== "string") return NextResponse.json({ error: "Titre invalide." }, { status: 400 });
    update.title = input.title.trim().slice(0, 200);
  }
  if (input.description !== undefined) {
    if (typeof input.description !== "string") return NextResponse.json({ error: "Description invalide." }, { status: 400 });
    update.description = input.description.trim().slice(0, 3000);
  }
  if (input.productId !== undefined) {
    if (input.productId !== null && typeof input.productId !== "string") return NextResponse.json({ error: "Produit invalide." }, { status: 400 });
    if (typeof input.productId === "string") {
      const { data: product } = await adminClient.from("products").select("id").eq("id", input.productId).maybeSingle();
      if (!product) return NextResponse.json({ error: "Le produit du catalogue sélectionné est introuvable." }, { status: 404 });
    }
    update.product_id = input.productId;
  }
  if (input.coverMediaId !== undefined) {
    if (input.coverMediaId !== null && typeof input.coverMediaId !== "string") return NextResponse.json({ error: "Photo invalide." }, { status: 400 });
    update.cover_media_id = input.coverMediaId;
  }
  if (input.displayOrder !== undefined) {
    if (typeof input.displayOrder !== "number" || !Number.isInteger(input.displayOrder) || input.displayOrder < 0) return NextResponse.json({ error: "Ordre invalide." }, { status: 400 });
    update.display_order = input.displayOrder;
  }
  if (input.status !== undefined) {
    if (!["draft", "published", "archived"].includes(String(input.status))) return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
    update.status = input.status;
  }
  if (Object.keys(update).length === 1) return NextResponse.json({ error: "Aucune modification reçue." }, { status: 400 });
  const { data, error } = await adminClient.from("collection_items").update(update).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: "L’élément n’a pas pu être enregistré." }, { status: 503 });
  await adminClient.from("cms_audit_log").insert({ action: "update", entity_type: "collection_item", entity_id: id, details: update }).maybeSingle();
  return NextResponse.json({ item: data });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { id } = await context.params;
  const { data: item } = await adminClient.from("collection_items").select("id,title").eq("id", id).maybeSingle();
  if (!item) return NextResponse.json({ error: "Élément introuvable." }, { status: 404 });
  const { error } = await adminClient.from("collection_items").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "L’élément n’a pas pu être supprimé." }, { status: 503 });
  await adminClient.from("cms_audit_log").insert({ action: "delete", entity_type: "collection_item", entity_id: id, details: { title: item.title } }).maybeSingle();
  return NextResponse.json({ deleted: true });
}
