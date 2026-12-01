import { NextResponse } from "next/server";
import { getEmailConfiguration } from "@/lib/email/configuration";
import { getOwnerSession } from "@/lib/supabase/owner";

async function ownerGuard() {
  const session = await getOwnerSession();
  if (!session.supabase) return { session, response: NextResponse.json({ error: "Supabase n’est pas configuré." }, { status: 503 }) };
  if (session.error) return { session, response: NextResponse.json({ error: session.error }, { status: 503 }) };
  if (!session.authenticated) return { session, response: NextResponse.json({ error: "Connexion propriétaire requise." }, { status: 401 }) };
  if (!session.owner) return { session, response: NextResponse.json({ error: "Accès propriétaire requis." }, { status: 403 }) };
  if (!session.adminClient) return { session, response: NextResponse.json({ error: "La clé serveur Supabase de gestion n’est pas configurée." }, { status: 503 }) };
  return { session, response: null };
}

export async function GET() {
  const { response } = await ownerGuard();
  if (response) return response;
  return NextResponse.json({ configuration: getEmailConfiguration() }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST() {
  const { response } = await ownerGuard();
  if (response) return response;
  const configuration = getEmailConfiguration();
  if (!configuration.ready) {
    return NextResponse.json({
      error: `Test impossible : ${configuration.issues.join(" ")}`,
      configuration,
    }, { status: 503 });
  }
  const apiKey = process.env.RESEND_API_KEY!;
  const from = process.env.RESEND_FROM_EMAIL!;
  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `my-dday-email-test:${new Date().toISOString().slice(0, 10)}`,
      },
      body: JSON.stringify({
        from,
        to: [configuration.ownerEmail],
        subject: "Test de configuration — MY DDAY EVENT",
        html: "<p>Test demandé depuis l’espace propriétaire.</p><p>Ce message confirme uniquement l’acceptation de l’envoi par Resend ; la réception finale doit être vérifiée dans la boîte de destination.</p>",
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    return NextResponse.json({
      error: `Resend n’a pas pu être contacté : ${error instanceof Error ? error.message : "erreur inconnue"}`,
    }, { status: 502 });
  }
  if (!providerResponse.ok) {
    return NextResponse.json({
      error: `Resend a refusé le test (HTTP ${providerResponse.status}). Vérifiez la clé et le domaine expéditeur.`,
    }, { status: 502 });
  }
  const body = await providerResponse.json() as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Resend a répondu sans identifiant d’envoi ; aucune confirmation n’est possible." }, { status: 502 });
  }
  return NextResponse.json({
    accepted: true,
    providerMessageId: body.id,
    recipient: configuration.ownerEmail,
    note: "Acceptation confirmée par Resend. La réception dans la boîte Gmail reste à vérifier.",
  });
}
