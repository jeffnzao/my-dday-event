import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Média indisponible." }, { status: 503 });
  const { data: media, error } = await supabase
    .from("media_assets")
    .select("storage_bucket,storage_object_path,status")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (error || !media?.storage_bucket || !media.storage_object_path) {
    return NextResponse.json({ error: "Média introuvable ou non publié." }, { status: 404 });
  }
  const storage = createSupabaseServiceClient();
  if (!storage) return NextResponse.json({ error: "Stockage indisponible." }, { status: 503 });
  const { data: signed, error: signedError } = await storage.storage
    .from(media.storage_bucket)
    .createSignedUrl(media.storage_object_path, 60);
  if (signedError || !signed?.signedUrl) return NextResponse.json({ error: "Le média n’a pas pu être ouvert." }, { status: 503 });
  return NextResponse.redirect(signed.signedUrl, { status: 307, headers: { "Cache-Control": "private, no-store" } });
}
