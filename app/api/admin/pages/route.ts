import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { parsePageContent, reservedPageSlugs, slugifyPage } from "@/lib/cms/pages";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function GET() {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  const { data, error } = await adminClient.from("site_pages").select("*").order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Les pages n’ont pas pu être chargées." }, { status: 503 });
  return NextResponse.json({ pages: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Page invalide." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Page invalide." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 200) : "";
  const id = slugifyPage(typeof input.slug === "string" ? input.slug : title);
  if (!id || reservedPageSlugs.has(id)) return NextResponse.json({ error: "Cette adresse est invalide ou déjà utilisée par le site." }, { status: 409 });
  const content = parsePageContent(input.content ?? {
    title,
    sections: [{ id: randomUUID(), type: "text", title, text: "", imageSrc: "", imageAlt: "", buttonLabel: "", buttonHref: "" }],
  });
  if (!content) return NextResponse.json({ error: "Le contenu de la page est invalide." }, { status: 400 });
  const { data, error } = await adminClient
    .from("site_pages")
    .insert({ id, title, draft_content: content, published_content: null, status: "draft" })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: "La page n’a pas pu être créée. Vérifiez que l’adresse n’existe pas déjà." }, { status: 409 });
  await adminClient.from("cms_audit_log").insert({ action: "create", entity_type: "site_page", entity_id: id, details: { title } }).maybeSingle();
  return NextResponse.json({ page: data }, { status: 201 });
}
