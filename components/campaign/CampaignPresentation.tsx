"use client";

import type { CampaignContent } from "@/lib/cms/campaigns";

export type CampaignImage = { src: string; alt: string } | null;

export function CampaignPresentation({ content, image, preview = false, onAction }: {
  content: CampaignContent;
  image: CampaignImage;
  preview?: boolean;
  onAction?: () => void;
}) {
  return (
    <div className={`campaign-presentation campaign-${content.format}`}>
      {content.format === "visual" && image && <div className="campaign-image"><img src={image.src} alt={image.alt} /></div>}
      <div className="campaign-copy">
        <span className="eyebrow">MY DDAY EVENT</span>
        {content.subtitle && <p className="campaign-subtitle">{content.subtitle}</p>}
        <h2 id={preview ? undefined : "campaign-public-title"}>{content.title || "Titre de votre campagne"}</h2>
        <p id={preview ? undefined : "campaign-public-description"} className="campaign-description">{content.description || "Votre message apparaîtra ici."}</p>
        {preview
          ? <span className="campaign-cta">{content.buttonLabel || "Appel à l’action"} <span aria-hidden="true">→</span></span>
          : <a className="campaign-cta" href={content.destination} onClick={onAction}>{content.buttonLabel} <span aria-hidden="true">→</span></a>}
      </div>
    </div>
  );
}
