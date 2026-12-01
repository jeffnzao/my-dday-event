import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function GET() {
  const { supabase, owner, authenticated, error } = await getOwnerSession();
  const headers = { "Cache-Control": "private, no-store" };
  if (!supabase) return NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503, headers });
  if (error) return NextResponse.json({ access: "error", owner: false, error }, { status: 503, headers });
  if (!authenticated) return NextResponse.json({ access: "unauthenticated", owner: false }, { status: 401, headers });
  if (!owner) return NextResponse.json({ access: "forbidden", owner: false }, { status: 403, headers });
  return NextResponse.json({ access: "owner", owner: true }, { headers });
}
