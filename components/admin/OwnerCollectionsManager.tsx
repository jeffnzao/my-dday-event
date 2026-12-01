"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useVisualEditor } from "@/lib/visual-editor";

type MediaAsset = { id: string; title: string; alt_text: string; src: string };
type CollectionItem = {
  id: string;
  collection_id: string;
  product_id: string | null;
  title: string;
  description: string;
  cover_media_id: string | null;
  display_order: number;
  status: "draft" | "published" | "archived";
  gallery_media?: Array<{ media_id: string }>;
};
type Collection = {
  id: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  complementary_text: string;
  category: string | null;
  cover_media_id: string | null;
  media_assets?: MediaAsset | null;
  display_order: number;
  status: "draft" | "published" | "archived";
  collection_items?: CollectionItem[];
  gallery_media?: Array<{ media_id: string }>;
};

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Une erreur est survenue.");
  return body as T;
}

export function OwnerCollectionsManager() {
  const { owner, editing } = useVisualEditor();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [editor, setEditor] = useState<Collection | null>(null);
  const [itemEditor, setItemEditor] = useState<CollectionItem | null>(null);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  async function load() {
    if (!owner) return;
    try {
      const [collectionsResult, mediaResult, productsResult] = await Promise.all([
        responseJson<{ collections: Collection[] }>(await fetch("/api/admin/collections", { cache: "no-store" })),
        responseJson<{ media: MediaAsset[] }>(await fetch("/api/admin/media-library", { cache: "no-store" })),
        responseJson<{ products: Array<{ id: string; name: string }> }>(await fetch("/api/admin/products", { cache: "no-store" })),
      ]);
      setCollections(collectionsResult.collections);
      setEditor((current) => current
        ? collectionsResult.collections.find((collection) => collection.id === current.id) ?? current
        : current);
      setMedia(mediaResult.media);
      setProducts(productsResult.products);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Les collections n’ont pas pu être chargées.");
    }
  }

  useEffect(() => { if (owner && editing) void load(); }, [owner, editing]);

  const sorted = useMemo(() => [...collections].sort((a, b) => a.display_order - b.display_order), [collections]);

  function openCreate() {
    setCreating(true);
    setSelectedMediaIds([]);
    setEditor({
      id: "",
      slug: "",
      name: "",
      title: "",
      description: "",
      complementary_text: "",
      category: null,
      cover_media_id: null,
      display_order: collections.length,
      status: "draft",
    });
  }

  function openEdit(collection: Collection) {
    setCreating(false);
    setEditor(collection);
    setSelectedMediaIds((collection.gallery_media ?? []).map((item) => item.media_id));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const isCreate = creating;
      const payload = {
        name: editor.name,
        title: editor.title,
        description: editor.description,
        complementaryText: editor.complementary_text,
        category: editor.category,
        coverMediaId: editor.cover_media_id,
        displayOrder: editor.display_order,
        status: editor.status,
      };
      const result = await responseJson<{ collection: Collection }>(await fetch(isCreate ? "/api/admin/collections" : `/api/admin/collections/${editor.id}`, {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }));
      await responseJson(await fetch("/api/admin/gallery-media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: "collection", entityId: result.collection.id, mediaIds: selectedMediaIds }),
      }));
      setMessage(isCreate ? "Collection créée." : "Collection enregistrée.");
      setEditor(null);
      setCreating(false);
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "La collection n’a pas pu être enregistrée.");
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemEditor || !editor) return;
    setSaving(true);
    setError(null);
    try {
      await responseJson(await fetch(itemEditor.id ? `/api/admin/collection-items/${itemEditor.id}` : "/api/admin/collection-items", {
        method: itemEditor.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionId: editor.id,
          productId: itemEditor.product_id,
          title: itemEditor.title,
          description: itemEditor.description,
          coverMediaId: itemEditor.cover_media_id,
          displayOrder: itemEditor.display_order,
          status: itemEditor.status,
        }),
      }));
      setItemEditor(null);
      await load();
      setMessage("Élément de collection enregistré.");
    } catch (itemError) {
      setError(itemError instanceof Error ? itemError.message : "L’élément n’a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(item: CollectionItem) {
    if (!window.confirm(`Supprimer « ${item.title} » ?`)) return;
    await responseJson(await fetch(`/api/admin/collection-items/${item.id}`, { method: "DELETE" }));
    await load();
  }

  async function archive(collection: Collection) {
    if (!window.confirm("Masquer cette collection ? Elle restera récupérable.")) return;
    setSaving(true);
    try {
      await responseJson(await fetch(`/api/admin/collections/${collection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      }));
      await load();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "La collection n’a pas pu être masquée.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(collection: Collection) {
    if (!window.confirm(`Supprimer définitivement « ${collection.name} » ? Les fichiers médias ne seront pas supprimés.`)) return;
    setSaving(true);
    try {
      await responseJson(await fetch(`/api/admin/collections/${collection.id}`, { method: "DELETE" }));
      setMessage("Collection supprimée.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "La collection n’a pas pu être supprimée.");
    } finally {
      setSaving(false);
    }
  }

  async function move(from: number, to: number) {
    if (from === to) return;
    const reordered = [...sorted];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    setCollections(reordered.map((collection, display_order) => ({ ...collection, display_order })));
    setSaving(true);
    try {
      await Promise.all(reordered.map((collection, display_order) =>
        fetch(`/api/admin/collections/${collection.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayOrder: display_order }),
        }),
      ));
      setMessage("Ordre des collections enregistré.");
    } catch {
      setError("La nouvelle organisation n’a pas pu être enregistrée.");
    } finally {
      setSaving(false);
    }
  }

  if (!owner || !editing) return null;

  return (
    <section className="owner-dynamic-manager">
      <div className="owner-dynamic-heading">
        <div><span className="eyebrow">Gestion des collections</span><h2>Collections éditoriales</h2></div>
        <button onClick={openCreate} type="button"><Plus size={14} /> Ajouter une collection</button>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="quote-error" role="alert">{error}</p>}
      <div className="owner-dynamic-list">
        {sorted.map((collection, index) => (
          <article
            draggable
            key={collection.id}
            onDragStart={() => setDragIndex(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => { if (dragIndex !== null) void move(dragIndex, index); setDragIndex(null); }}
          >
            <GripVertical size={15} />
            <div><strong>{collection.name}</strong><small>{collection.status === "published" ? "Publié" : collection.status === "archived" ? "Masqué" : "Brouillon"}</small></div>
            <button onClick={() => openEdit(collection)} type="button">Modifier</button>
            <button onClick={() => void archive(collection)} type="button">Masquer</button>
            <button className="owner-danger" disabled={saving} onClick={() => void remove(collection)} type="button"><Trash2 size={14} /></button>
          </article>
        ))}
      </div>
      {editor && (
        <div className="owner-dynamic-modal" role="dialog" aria-modal="true" aria-label="Modifier une collection">
          <form onSubmit={save}>
            <h3>{creating ? "Nouvelle collection" : "Modifier la collection"}</h3>
            <label>Nom<input required maxLength={160} value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} /></label>
            <label>Titre<input required maxLength={200} value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} /></label>
            <label>Description<textarea maxLength={3000} rows={4} value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} /></label>
            <label>Texte complémentaire<textarea maxLength={3000} rows={3} value={editor.complementary_text} onChange={(event) => setEditor({ ...editor, complementary_text: event.target.value })} /></label>
            <label>Catégorie<select value={editor.category ?? ""} onChange={(event) => setEditor({ ...editor, category: event.target.value || null })}>
              <option value="">Sans catégorie</option><option value="tables">Tables</option><option value="chaises">Chaises</option><option value="decoration">Décoration</option><option value="mariages">Mariages</option>
            </select></label>
            <label>Photo de couverture<select value={editor.cover_media_id ?? ""} onChange={(event) => setEditor({ ...editor, cover_media_id: event.target.value || null })}>
              <option value="">Aucune image</option>
              {media.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select></label>
            <label>Galerie de la collection
              <div className="owner-media-picker">
                {media.map((item) => (
                  <label key={item.id}>
                    <input type="checkbox" checked={selectedMediaIds.includes(item.id)} onChange={(event) => setSelectedMediaIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />
                    <span>{item.title}</span>
                  </label>
                ))}
              </div>
            </label>
            {!creating && (
              <div className="owner-collection-items">
                <strong>Éléments de la collection</strong>
                {(editor.collection_items ?? []).map((item) => (
                  <div key={item.id}>
                    <span>{item.title}</span>
                    <button type="button" onClick={() => setItemEditor(item)}>Modifier</button>
                    <button className="owner-danger" type="button" onClick={() => void removeItem(item)}><Trash2 size={14} /></button>
                  </div>
                ))}
                <button type="button" onClick={() => setItemEditor({
                  id: "", collection_id: editor.id, product_id: null, title: "", description: "",
                  cover_media_id: null, display_order: editor.collection_items?.length ?? 0, status: "draft",
                })}><Plus size={14} /> Ajouter un élément</button>
              </div>
            )}
            <label>Statut<select value={editor.status} onChange={(event) => setEditor({ ...editor, status: event.target.value as Collection["status"] })}>
              <option value="draft">Brouillon</option><option value="published">Publié</option><option value="archived">Masqué</option>
            </select></label>
            <div className="owner-dynamic-actions"><button type="button" onClick={() => { setEditor(null); setCreating(false); }}>Annuler</button><button disabled={saving} type="submit">{saving ? "Enregistrement…" : "Enregistrer"}</button></div>
          </form>
          {itemEditor && (
            <form className="owner-collection-item-form" onSubmit={saveItem}>
              <h3>{itemEditor.id ? "Modifier l’élément" : "Nouvel élément"}</h3>
              <label>Titre<input required maxLength={200} value={itemEditor.title} onChange={(event) => setItemEditor({ ...itemEditor, title: event.target.value })} /></label>
              <label>Description<textarea maxLength={3000} rows={3} value={itemEditor.description} onChange={(event) => setItemEditor({ ...itemEditor, description: event.target.value })} /></label>
              <label>Produit du catalogue<select value={itemEditor.product_id ?? ""} onChange={(event) => setItemEditor({ ...itemEditor, product_id: event.target.value || null })}>
                <option value="">Élément éditorial sans produit</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select></label>
              <label>Photo<select value={itemEditor.cover_media_id ?? ""} onChange={(event) => setItemEditor({ ...itemEditor, cover_media_id: event.target.value || null })}>
                <option value="">Aucune image</option>
                {media.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select></label>
              <label>Statut<select value={itemEditor.status} onChange={(event) => setItemEditor({ ...itemEditor, status: event.target.value as CollectionItem["status"] })}>
                <option value="draft">Brouillon</option><option value="published">Publié</option><option value="archived">Masqué</option>
              </select></label>
              <div className="owner-dynamic-actions"><button type="button" onClick={() => setItemEditor(null)}>Annuler</button><button disabled={saving} type="submit">Enregistrer l’élément</button></div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
