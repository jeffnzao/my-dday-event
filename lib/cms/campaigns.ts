export type CampaignContent = {
  title: string;
  subtitle: string;
  description: string;
  buttonLabel: string;
  destination: string;
  format: "visual" | "compact";
  mediaId: string | null;
  delaySeconds: number;
  frequencyDays: number;
  startsAt: string | null;
  endsAt: string | null;
  priority: number;
  enabled: boolean;
};

export type Campaign = {
  id: string;
  draft_content: CampaignContent;
  published_content: CampaignContent | null;
  enabled: boolean;
  updated_at: string;
};

export const emptyCampaign: CampaignContent = {
  title: "", subtitle: "", description: "", buttonLabel: "", destination: "",
  format: "compact", mediaId: null, delaySeconds: 5, frequencyDays: 7,
  startsAt: null, endsAt: null, priority: 0, enabled: false,
};

export function validDestination(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !/[\u0000-\u001f\u007f]/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function parseCampaign(value: unknown, publishing = false): CampaignContent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const c = value as Record<string, unknown>;
  const limits: Record<string, number> = { title: 160, subtitle: 200, description: 1200, buttonLabel: 80, destination: 500 };
  for (const [field, max] of Object.entries(limits)) {
    if (typeof c[field] !== "string" || c[field].length > max) return null;
  }
  if (c.format !== "visual" && c.format !== "compact") return null;
  if (c.mediaId !== null && (typeof c.mediaId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c.mediaId))) return null;
  if (!Number.isInteger(c.delaySeconds) || typeof c.delaySeconds !== "number" || c.delaySeconds < 1 || c.delaySeconds > 300) return null;
  if (!Number.isInteger(c.frequencyDays) || typeof c.frequencyDays !== "number" || c.frequencyDays < 1 || c.frequencyDays > 365) return null;
  if (!Number.isInteger(c.priority) || typeof c.priority !== "number" || c.priority < -1000 || c.priority > 1000) return null;
  if (typeof c.enabled !== "boolean") return null;
  for (const date of [c.startsAt, c.endsAt]) {
    if (date !== null && (typeof date !== "string" || !Number.isFinite(Date.parse(date)))) return null;
  }
  if (typeof c.startsAt === "string" && typeof c.endsAt === "string" && Date.parse(c.startsAt) >= Date.parse(c.endsAt)) return null;
  const title = (c.title as string).trim();
  const subtitle = (c.subtitle as string).trim();
  const description = (c.description as string).trim();
  const buttonLabel = (c.buttonLabel as string).trim();
  const destination = (c.destination as string).trim();
  if (destination && !validDestination(destination)) return null;
  if (publishing && (!title || !description || !buttonLabel || !validDestination(destination) || (c.format === "visual" && !c.mediaId))) return null;
  return {
    title, subtitle, description, buttonLabel, destination,
    format: c.format, mediaId: c.mediaId as string | null,
    delaySeconds: c.delaySeconds, frequencyDays: c.frequencyDays,
    startsAt: c.startsAt as string | null, endsAt: c.endsAt as string | null,
    priority: c.priority, enabled: c.enabled,
  };
}

export function campaignIsCurrent(campaign: CampaignContent, now = Date.now()) {
  return campaign.enabled &&
    (!campaign.startsAt || Date.parse(campaign.startsAt) <= now) &&
    (!campaign.endsAt || Date.parse(campaign.endsAt) > now);
}
