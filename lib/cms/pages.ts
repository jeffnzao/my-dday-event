export const pageSectionTypes = [
  { value: "banner", label: "Bannière avec image" },
  { value: "text-image", label: "Texte et image" },
  { value: "gallery", label: "Galerie" },
  { value: "collections", label: "Grille de collections" },
  { value: "products", label: "Grille de produits" },
  { value: "theme", label: "Présentation d’un thème" },
  { value: "text", label: "Section de texte" },
  { value: "cta", label: "Appel à l’action" },
] as const;

export type PageSectionType = typeof pageSectionTypes[number]["value"];
export type PageSection = {
  id: string;
  type: PageSectionType;
  title: string;
  text: string;
  imageSrc: string;
  imageAlt: string;
  buttonLabel: string;
  buttonHref: string;
};
export type CmsPageContent = { title: string; sections: PageSection[] };
export type CmsPage = {
  id: string;
  title: string;
  status: "draft" | "published";
  draft_content: CmsPageContent;
  published_content: CmsPageContent | null;
  published_at: string | null;
  updated_at: string;
};

export const reservedPageSlugs = new Set([
  "api", "collection", "comment-louer", "conditions-de-location", "conditions-location",
  "confidentialite", "devis", "espace-proprietaire", "gestion-donnees-personnelles",
  "mariages", "mentions-legales", "page",
]);

export function slugifyPage(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

export function parsePageContent(value: unknown): CmsPageContent | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (typeof input.title !== "string" || input.title.trim().length < 1 || input.title.length > 200) return null;
  if (!Array.isArray(input.sections) || input.sections.length > 100) return null;
  const allowedTypes = new Set(pageSectionTypes.map((section) => section.value));
  const sections: PageSection[] = [];
  for (const candidate of input.sections) {
    if (!candidate || typeof candidate !== "object") return null;
    const section = candidate as Record<string, unknown>;
    if (typeof section.id !== "string" || !/^[a-z0-9-]{1,80}$/i.test(section.id)) return null;
    if (typeof section.type !== "string" || !allowedTypes.has(section.type as PageSectionType)) return null;
    const strings = ["title", "text", "imageSrc", "imageAlt", "buttonLabel", "buttonHref"];
    if (strings.some((key) => typeof section[key] !== "string")) return null;
    if (String(section.title).length > 300 || String(section.text).length > 5000 ||
      String(section.imageSrc).length > 1000 || String(section.imageAlt).length > 300 ||
      String(section.buttonLabel).length > 100 || String(section.buttonHref).length > 500) return null;
    if (String(section.imageSrc) && !String(section.imageSrc).startsWith("/") &&
      !String(section.imageSrc).startsWith("https://")) return null;
    if (String(section.buttonHref) && !String(section.buttonHref).startsWith("/") &&
      !String(section.buttonHref).startsWith("https://")) return null;
    sections.push({
      id: section.id,
      type: section.type as PageSectionType,
      title: String(section.title).trim(),
      text: String(section.text).trim(),
      imageSrc: String(section.imageSrc).trim(),
      imageAlt: String(section.imageAlt).trim(),
      buttonLabel: String(section.buttonLabel).trim(),
      buttonHref: String(section.buttonHref).trim(),
    });
  }
  return { title: input.title.trim(), sections };
}
