import { NextResponse, type NextRequest } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Élément invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Élément invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const collectionId = typeof input.collectionId === "string" ? input.collectionId : "";
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 200) : "";
  const description = typeof input.description === "string" ? input.description.trim().slice(0, 3000) : "";
  const productId = typeof input.productId === "string" ? input.productId : null;
  const coverMediaId = typeof input.coverMediaId === "string" ? input.coverMediaId : null;
  const displayOrder = typeof input.displayOrder === "number" && Number.isInteger(input.displayOrder) && input.displayOrder >= 0 ? input.displayOrder : 0;
  const status = input.status === "published" ? "published" : input.status === "archived" ? "archived" : "draft";
  if (!/^[0-9a-f-]{36}$/i.test(collectionId) || !title) return NextResponse.json({ error: "La collection et le titre sont obligatoires." }, { status: 400 });
  if (productId) {
    const { data: product } = await adminClient.from("products").select("id").eq("id", productId).maybeSingle();
    if (!product) return NextResponse.json({ error: "Le produit du catalogue sélectionné est introuvable." }, { status: 404 });
  }
  const { data, error } = await adminClient.from("collection_items").insert({
    collection_id: collectionId,
    product_id: productId,
    title,
    description,
    cover_media_id: coverMediaId,
    display_order: displayOrder,
    status,
  }).select("*").single();
  if (error) return NextResponse.json({ error: "L’élément n’a pas pu être créé." }, { status: 409 });
  await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "collection_item", entity_id: data.id, details: { title, productId } }).maybeSingle();
  return NextResponse.json({ item: data }, { status: 201 });
}
