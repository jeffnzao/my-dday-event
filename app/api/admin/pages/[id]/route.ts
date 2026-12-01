import { NextResponse, type NextRequest } from "next/server";
import { parsePageContent } from "@/lib/cms/pages";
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
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Page invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Page invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const content = parsePageContent(input.content);
  if (!content) return NextResponse.json({ error: "Le contenu de la page est invalide." }, { status: 400 });
  const action = input.action === "publish" ? "publish" : input.action === "unpublish" ? "unpublish" : "save";
  if (action === "publish" && content.sections.length === 0) {
    return NextResponse.json({ error: "Une page vide ne peut pas être publiée." }, { status: 400 });
  }
  const update = {
    title: content.title,
    draft_content: content,
    published_content: action === "publish" ? content : undefined,
    status: action === "publish" ? "published" : action === "unpublish" ? "draft" : undefined,
    published_at: action === "publish" ? new Date().toISOString() : undefined,
    updated_at: new Date().toISOString(),
  };
  const cleanUpdate = Object.fromEntries(Object.entries(update).filter(([, value]) => value !== undefined));
  const { data, error } = await adminClient.from("site_pages").update(cleanUpdate).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: "La page n’a pas pu être enregistrée." }, { status: 503 });
  if (action === "publish") {
    await adminClient.from("cms_audit_log").insert({ action: "publish", entity_type: "site_page", entity_id: id, details: { title: content.title } }).maybeSingle();
  }
  return NextResponse.json({ page: data });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { id } = await context.params;
  const { error } = await adminClient.from("site_pages").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "La page n’a pas pu être supprimée." }, { status: 503 });
  return NextResponse.json({ deleted: true });
}
