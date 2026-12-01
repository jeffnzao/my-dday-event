"use client";

import { useState, type FormEvent } from "react";
import { catalogCategories } from "@/lib/catalog/categories";
import type { CatalogProduct } from "@/lib/catalog/types";
import { OwnerImageManager } from "@/components/admin/OwnerImageManager";

type OwnerProductEditorProps = {
  product: CatalogProduct;
  onClose: () => void;
};

export function OwnerProductEditor({ product, onClose }: OwnerProductEditorProps) {
  const [draft, setDraft] = useState<CatalogProduct>({ ...product, gallery: [...product.gallery] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function setField<K extends keyof CatalogProduct>(field: K, value: CatalogProduct[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, create: false }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Le produit n’a pas pu être enregistré.");
      setMessage("Produit enregistré.");
      window.setTimeout(() => window.location.reload(), 250);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Le produit n’a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-product-editor-backdrop" role="presentation">
      <form aria-labelledby="owner-product-editor-title" className="owner-product-editor" onSubmit={submit}>
        <div className="owner-product-editor-heading">
          <div><span className="eyebrow">Modification directe</span><h2 id="owner-product-editor-title">{product.name}</h2></div>
          <button aria-label="Fermer" onClick={onClose} type="button">×</button>
        </div>
        <div className="owner-product-editor-grid">
          <label>Nom<input maxLength={160} required value={draft.name} onChange={(event) => setField("name", event.target.value)} /></label>
          <label>Catégorie<select value={draft.category} onChange={(event) => setField("category", event.target.value)}>
            {catalogCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select></label>
          <label className="owner-product-editor-wide">Description<textarea maxLength={2000} rows={4} value={draft.description} onChange={(event) => setField("description", event.target.value)} /></label>
          <label>Prix (€)<input min="0" step="0.01" type="number" value={draft.price ?? ""} onChange={(event) => setField("price", event.target.value === "" ? null : Number(event.target.value))} /></label>
          <label>État du tarif<select value={draft.pricingStatus} onChange={(event) => setField("pricingStatus", event.target.value as CatalogProduct["pricingStatus"])}>
            <option value="to_confirm">À confirmer</option>
            <option value="confirmed">Confirmé</option>
            <option value="unpriced">Sans tarif</option>
          </select></label>
          <OwnerImageManager
            gallery={draft.gallery}
            primaryImage={draft.image}
            onGalleryChange={(gallery) => setField("gallery", gallery)}
            onPrimaryChange={(image) => setField("image", image)}
          />
          <label className="owner-product-editor-check"><input checked={draft.isActive} type="checkbox" onChange={(event) => setField("isActive", event.target.checked)} /> Produit visible</label>
        </div>
        {error && <p className="quote-error" role="alert">{error}</p>}
        {message && <p className="admin-message" role="status">{message}</p>}
        <div className="owner-product-editor-actions">
          <button type="button" onClick={onClose}>Annuler</button>
          <button className="owner-product-editor-save" disabled={saving} type="submit">{saving ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </form>
    </div>
  );
}
