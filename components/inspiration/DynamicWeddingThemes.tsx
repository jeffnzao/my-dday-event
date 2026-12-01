"use client";

import { useEffect, useState } from "react";
import { OwnerWeddingThemesManager } from "@/components/admin/OwnerWeddingThemesManager";

type MediaAsset = { id: string; title: string; alt_text: string; src: string };
type Theme = {
  id: string;
  name: string;
  title: string;
  description: string;
  media_assets?: MediaAsset | null;
  gallery_media?: Array<{ display_order: number; media_assets?: MediaAsset | null }>;
};

export function DynamicWeddingThemes() {
  const [themes, setThemes] = useState<Theme[]>([]);
  useEffect(() => {
    let active = true;
    fetch("/api/public/wedding-themes", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (active && response.ok && Array.isArray(result.themes)) setThemes(result.themes);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <>
      <OwnerWeddingThemesManager />
      {themes.length > 0 && (
        <section className="dynamic-wedding-themes" aria-label="Thèmes de mariage publiés">
          {themes.map((theme) => {
            const gallery = (theme.gallery_media ?? [])
              .sort((a, b) => a.display_order - b.display_order)
              .map((item) => item.media_assets)
              .filter((item): item is MediaAsset => Boolean(item));
            return (
              <article key={theme.id}>
                {theme.media_assets?.src && <img alt={theme.media_assets.alt_text || theme.name} src={theme.media_assets.src} />}
                <div><span className="eyebrow">Thème</span><h2>{theme.title || theme.name}</h2><p>{theme.description}</p></div>
                {gallery.length > 0 && (
                  <div className="dynamic-wedding-gallery">
                    {gallery.map((item) => <img key={item.id} alt={item.alt_text || item.title} src={item.src} />)}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
