import type { SupabaseClient } from "@supabase/supabase-js";

type QuoteEmailItem = {
  product_id: string;
  product_name: string;
  variant_name: string | null;
  quantity: number;
  unit_price: number | null;
  price_unit: string | null;
};

export type QuoteEmailPayload = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  event_date: string;
  venue: string;
  city: string;
  guest_count: number;
  event_type: string;
  installation_requested: boolean;
  comments: string;
};

type NotificationStatus = "sent" | "not_configured" | "failed" | "partial";
type RecipientType = "owner" | "customer";

export const DEFAULT_OWNER_EMAIL = "myddayevent@gmail.com";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function formattedPrice(item: QuoteEmailItem) {
  if (item.unit_price === null) return "Tarif à confirmer";
  return `${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(item.unit_price)}${item.price_unit ? ` (${escapeHtml(item.price_unit)})` : ""}`;
}

function ownerContent(
  requestId: string,
  payload: QuoteEmailPayload,
  items: QuoteEmailItem[],
  receivedAt: string,
  ownerUrl: string,
) {
  const itemRows = items.map((item) => (
    `<li><strong>${escapeHtml(item.product_name)}</strong>${item.variant_name ? ` — ${escapeHtml(item.variant_name)}` : ""}<br>` +
    `Référence : ${escapeHtml(item.product_id)} · Quantité : ${item.quantity} · ${formattedPrice(item)}</li>`
  )).join("");
  const optionalLocation = payload.venue || payload.city
    ? `<p><strong>Lieu :</strong> ${escapeHtml([payload.venue, payload.city].filter(Boolean).join(", "))}</p>`
    : "";
  const optionalComments = payload.comments
    ? `<h3>Commentaires</h3><p>${escapeHtml(payload.comments).replace(/\n/g, "<br>")}</p>`
    : "";
  return `
    <h1>Nouvelle demande de devis</h1>
    <p><strong>Numéro :</strong> ${escapeHtml(requestId)}</p>
    <p><strong>Reçue le :</strong> ${escapeHtml(receivedAt)}</p>
    <p><strong>Statut :</strong> Nouvelle</p>
    <h2>Client</h2>
    <p>${escapeHtml(payload.first_name)} ${escapeHtml(payload.last_name)}<br>
      <a href="mailto:${escapeHtml(payload.email)}">${escapeHtml(payload.email)}</a><br>
      ${escapeHtml(payload.phone)}</p>
    <p><strong>Événement :</strong> ${escapeHtml(payload.event_type)} le ${escapeHtml(payload.event_date)}</p>
    ${optionalLocation}
    <p><strong>Invités :</strong> ${payload.guest_count}<br>
      <strong>Installation souhaitée :</strong> ${payload.installation_requested ? "Oui" : "Non"}</p>
    <h2>Produits demandés</h2><ul>${itemRows}</ul>
    ${optionalComments}
    <p><a href="${escapeHtml(ownerUrl)}">Ouvrir l’espace propriétaire</a></p>`;
}

function customerContent(requestId: string, payload: QuoteEmailPayload, receivedAt: string) {
  return `
    <h1>Votre demande a bien été enregistrée</h1>
    <p>Bonjour ${escapeHtml(payload.first_name)},</p>
    <p>Nous avons reçu votre demande de devis le ${escapeHtml(receivedAt)}.</p>
    <p><strong>Numéro de demande :</strong> ${escapeHtml(requestId)}<br>
      <strong>Événement :</strong> ${escapeHtml(payload.event_type)} le ${escapeHtml(payload.event_date)}</p>
    <p>La disponibilité du matériel reste à confirmer. Cette demande ne constitue pas une réservation.</p>
    <p>MY DDAY EVENT vous recontactera après étude de votre projet.</p>`;
}

export async function sendQuoteNotifications(
  adminClient: SupabaseClient,
  requestId: string,
  payload: QuoteEmailPayload,
  items: QuoteEmailItem[],
  origin: string,
  receivedAt = new Date().toISOString(),
): Promise<NotificationStatus> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const configuredOwnerEmail = process.env.DDAY_EVENT_OWNER_EMAIL?.trim() || "";
  const ownerEmail = configuredOwnerEmail.toLowerCase() === DEFAULT_OWNER_EMAIL
    ? configuredOwnerEmail
    : DEFAULT_OWNER_EMAIL;
  const notifications: Array<{
    recipientType: RecipientType;
    to: string;
    subject: string;
    html: string;
  }> = [
    {
      recipientType: "owner",
      to: ownerEmail,
      subject: `Nouvelle demande MY DDAY EVENT — ${requestId.slice(0, 8)}`,
      html: ownerContent(requestId, payload, items, receivedAt, `${origin}/espace-proprietaire`),
    },
    {
      recipientType: "customer",
      to: payload.email,
      subject: `Confirmation de votre demande MY DDAY EVENT — ${requestId.slice(0, 8)}`,
      html: customerContent(requestId, payload, receivedAt),
    },
  ];

  const configured = Boolean(
    apiKey &&
    from &&
    configuredOwnerEmail.toLowerCase() === DEFAULT_OWNER_EMAIL,
  );
  const results = await Promise.all(notifications.map(async (notification) => {
    const { data: existing } = await adminClient
      .from("request_email_notifications")
      .select("status,attempt_count")
      .eq("request_id", requestId)
      .eq("recipient_type", notification.recipientType)
      .maybeSingle();
    if (existing?.status === "sent") return true;
    if (!configured) {
      await adminClient.from("request_email_notifications").upsert({
        request_id: requestId,
        recipient_type: notification.recipientType,
        recipient_email: notification.to,
        status: "failed",
        last_error: "Configuration e-mail incomplète ou destinataire propriétaire invalide.",
        last_attempt_at: new Date().toISOString(),
      }, { onConflict: "request_id,recipient_type" });
      return false;
    }

    let messageId: string | null = null;
    let errorMessage: string | null = null;
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `${requestId}:${notification.recipientType}`,
        },
        body: JSON.stringify({
          from,
          to: [notification.to],
          subject: notification.subject,
          html: notification.html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) {
        const body = await response.json() as { id?: string };
        if (typeof body.id === "string" && body.id.trim()) {
          messageId = body.id;
        } else {
          errorMessage = "Resend a répondu sans identifiant d’envoi ; aucun accusé d’acceptation n’est disponible.";
        }
      } else {
        errorMessage = `Le fournisseur e-mail a refusé l’envoi (HTTP ${response.status}).`;
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : "Erreur inconnue du fournisseur e-mail.";
    }

    const sent = errorMessage === null && Boolean(messageId);
    const { error: updateError } = await adminClient
      .from("request_email_notifications")
      .upsert({
        request_id: requestId,
        recipient_type: notification.recipientType,
        recipient_email: notification.to,
        status: sent ? "sent" : "failed",
        attempt_count: (existing?.attempt_count ?? 0) + 1,
        provider_message_id: messageId,
        last_error: errorMessage,
        last_attempt_at: new Date().toISOString(),
        sent_at: sent ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "request_id,recipient_type" });
    if (updateError) {
      console.error("Quote notification state could not be persisted:", updateError.message);
    }
    return sent;
  }));

  if (!configured) return "not_configured";
  if (results.every(Boolean)) return "sent";
  if (results.some(Boolean)) return "partial";
  return "failed";
}
