import Link from "next/link";
import { DynamicCollectionsSection } from "@/components/catalog/DynamicCollectionsSection";
import { DynamicWeddingThemes } from "@/components/inspiration/DynamicWeddingThemes";
import type { CmsPageContent } from "@/lib/cms/pages";

export function CmsPageRenderer({ content }: { content: CmsPageContent }) {
  return (
    <div className="cms-page">
      <header className="cms-page-heading"><span className="eyebrow">MY DDAY EVENT</span><h1>{content.title}</h1></header>
      {content.sections.map((section) => {
        if (section.type === "collections") return <DynamicCollectionsSection key={section.id} />;
        if (section.type === "theme") return <DynamicWeddingThemes key={section.id} />;
        if (section.type === "products") {
          return <section className="cms-section cms-cta" key={section.id}><h2>{section.title}</h2><p>{section.text}</p><Link className="button button-dark" href="/collection">Voir le catalogue</Link></section>;
        }
        const withImage = section.type === "banner" || section.type === "text-image" || section.type === "gallery";
        return (
          <section className={`cms-section cms-section-${section.type}${section.type === "banner" ? " cms-banner" : ""}`} key={section.id}>
            {withImage && section.imageSrc && <img alt={section.imageAlt || section.title} src={section.imageSrc} />}
            <div>
              {section.title && <h2>{section.title}</h2>}
              {section.text && <p>{section.text}</p>}
              {section.type === "cta" && section.buttonHref && (
                <Link className="button button-dark" href={section.buttonHref}>{section.buttonLabel || "En savoir plus"}</Link>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
