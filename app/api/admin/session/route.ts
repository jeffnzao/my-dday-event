import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/supabase/owner";

export async function GET() {
  const { owner, authenticated, error } = await getOwnerSession();
  if (error) return NextResponse.json({ error }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  if (!authenticated) return NextResponse.json({ owner: false }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  if (!owner) return NextResponse.json({ owner: false }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json({ owner: true }, { headers: { "Cache-Control": "private, no-store" } });
}
