import { NextResponse, type NextRequest } from "next/server";
import { sendQuoteNotifications, type QuoteEmailPayload } from "@/lib/email/quotes";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { supabase, adminClient, owner, authenticated, error: permissionError } = await getOwnerSession();
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 });
  if (permissionError) return NextResponse.json({ error: permissionError }, { status: 503 });
  if (!authenticated) return NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 });
  if (!owner) return NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 });
  if (!adminClient) return NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Identifiant de demande invalide." }, { status: 400 });
  }
  const { data: quote, error } = await adminClient
    .from("requests")
    .select("*, request_items(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ error: "La demande n’a pas pu être chargée." }, { status: 503 });
  }
  if (!quote) return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });

  const payload: QuoteEmailPayload = {
    first_name: quote.first_name,
    last_name: quote.last_name,
    email: quote.email,
    phone: quote.phone,
    event_date: quote.event_date,
    venue: quote.venue,
    city: quote.city,
    guest_count: quote.guest_count,
    event_type: quote.event_type,
    installation_requested: quote.installation_requested,
    comments: quote.comments,
  };
  const items = (quote.request_items ?? []).map((item: {
    product_id: string | null;
    product_name: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number | null;
    price_unit: string | null;
  }) => ({
    product_id: item.product_id ?? "référence-archivée",
    product_name: item.product_name,
    variant_name: item.variant_name,
    quantity: item.quantity,
    unit_price: item.unit_price,
    price_unit: item.price_unit,
  }));
  const result = await sendQuoteNotifications(
    adminClient,
    id,
    payload,
    items,
    request.nextUrl.origin,
    quote.created_at,
  );
  return NextResponse.json({ emailNotification: result });
}
