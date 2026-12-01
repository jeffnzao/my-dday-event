"use client";

import { useEffect, useState } from "react";
import { OwnerCollectionsManager } from "@/components/admin/OwnerCollectionsManager";

type MediaAsset = { id: string; title: string; alt_text: string; src: string };
type Collection = {
  id: string;
  name: string;
  title: string;
  description: string;
  complementary_text: string;
  media_assets?: MediaAsset | null;
  gallery_media?: Array<{ display_order: number; media_assets?: MediaAsset | null }>;
  collection_items?: Array<{
    id: string;
    title: string;
    description: string;
    media_assets?: MediaAsset | null;
    status: string;
  }>;
};

export function DynamicCollectionsSection() {
  const [collections, setCollections] = useState<Collection[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/public/collections", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (active && response.ok && Array.isArray(result.collections)) setCollections(result.collections);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <>
      <OwnerCollectionsManager />
      {collections.length > 0 && (
        <section className="dynamic-collections" aria-label="Collections éditoriales">
          {collections.map((collection) => (
            <article key={collection.id}>
              {collection.media_assets?.src && (
                <img alt={collection.media_assets.alt_text || collection.name} src={collection.media_assets.src} />
              )}
              <div>
                <span className="eyebrow">{collection.name}</span>
                <h2>{collection.title}</h2>
                {collection.description && <p>{collection.description}</p>}
                {collection.complementary_text && <small>{collection.complementary_text}</small>}
              </div>
              {(collection.gallery_media ?? []).length > 0 && (
                <div className="dynamic-collection-gallery">
                  {[...collection.gallery_media!]
                    .sort((a, b) => a.display_order - b.display_order)
                    .map((item) => item.media_assets)
                    .filter((item): item is MediaAsset => Boolean(item))
                    .map((item) => <img key={item.id} alt={item.alt_text || item.title} src={item.src} />)}
                </div>
              )}
              {(collection.collection_items ?? []).length > 0 && (
                <div className="dynamic-collection-items">
                  {collection.collection_items!.map((item) => (
                    <section key={item.id}>
                      {item.media_assets?.src && <img alt={item.media_assets.alt_text || item.title} src={item.media_assets.src} />}
                      <h3>{item.title}</h3>
                      {item.description && <p>{item.description}</p>}
                    </section>
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
