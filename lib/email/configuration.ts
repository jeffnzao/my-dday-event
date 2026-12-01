export function getEmailConfiguration() {
  const apiKeyConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const fromConfigured = Boolean(process.env.RESEND_FROM_EMAIL?.trim());
  const configuredOwnerEmail = process.env.DDAY_EVENT_OWNER_EMAIL?.trim() || "";
  const ownerEmail = configuredOwnerEmail || "myddayevent@gmail.com";
  const ownerEmailConfigured = configuredOwnerEmail.toLowerCase() === "myddayevent@gmail.com";
  const issues = [
    !apiKeyConfigured ? "RESEND_API_KEY n’est pas configurée." : null,
    !fromConfigured ? "RESEND_FROM_EMAIL n’est pas configurée." : null,
    !ownerEmailConfigured
      ? "DDAY_EVENT_OWNER_EMAIL doit être défini sur myddayevent@gmail.com."
      : null,
  ].filter((issue): issue is string => Boolean(issue));
  return {
    ready: issues.length === 0,
    apiKeyConfigured,
    fromConfigured,
    ownerEmailConfigured,
    ownerEmail,
    issues,
  };
}
