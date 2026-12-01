"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useVisualEditor } from "@/lib/visual-editor";

type MediaAsset = { id: string; title: string; alt_text: string; src: string };
type Theme = {
  id: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  cover_media_id: string | null;
  media_assets?: MediaAsset | null;
  gallery_media?: Array<{ id: string; media_id: string; display_order: number; media_assets?: MediaAsset | null }>;
  display_order: number;
  status: "draft" | "published" | "archived";
};

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Une erreur est survenue.");
  return body as T;
}

export function OwnerWeddingThemesManager() {
  const { owner, editing } = useVisualEditor();
  const [themes, setThemes] = useState<Theme[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [editor, setEditor] = useState<Theme | null>(null);
  const [creating, setCreating] = useState(false);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  async function load() {
    if (!owner) return;
    try {
      const [themeResult, mediaResult] = await Promise.all([
        responseJson<{ themes: Theme[] }>(await fetch("/api/admin/wedding-themes", { cache: "no-store" })),
        responseJson<{ media: MediaAsset[] }>(await fetch("/api/admin/media-library", { cache: "no-store" })),
      ]);
      setThemes(themeResult.themes);
      setMedia(mediaResult.media);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Les thèmes n’ont pas pu être chargés.");
    }
  }

  useEffect(() => { if (owner && editing) void load(); }, [owner, editing]);

  const sorted = useMemo(() => [...themes].sort((a, b) => a.display_order - b.display_order), [themes]);

  function openCreate() {
    setCreating(true);
    setSelectedMediaIds([]);
    setEditor({
      id: "",
      slug: "",
      name: "",
      title: "",
      description: "",
      cover_media_id: null,
      display_order: themes.length,
      status: "draft",
    });
  }

  function openEdit(theme: Theme) {
    setCreating(false);
    setEditor(theme);
    setSelectedMediaIds((theme.gallery_media ?? []).map((item) => item.media_id));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload = {
        name: editor.name,
        title: editor.title,
        description: editor.description,
        coverMediaId: editor.cover_media_id,
        displayOrder: editor.display_order,
        status: editor.status,
        mediaIds: selectedMediaIds,
      };
      const result = await responseJson<{ theme: Theme }>(await fetch(creating ? "/api/admin/wedding-themes" : `/api/admin/wedding-themes/${editor.id}`, {
        method: creating ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }));
      if (!creating) {
        await responseJson(await fetch("/api/admin/gallery-media", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entityType: "wedding_theme", entityId: editor.id, mediaIds: selectedMediaIds }),
        }));
      }
      setMessage(creating ? "Thème créé." : "Thème enregistré.");
      setEditor(null);
      setCreating(false);
      await load();
      void result;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Le thème n’a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(theme: Theme) {
    if (!window.confirm(`Supprimer définitivement « ${theme.name} » ? Les fichiers médias ne seront pas supprimés.`)) return;
    setSaving(true);
    try {
      await responseJson(await fetch(`/api/admin/wedding-themes/${theme.id}`, { method: "DELETE" }));
      setMessage("Thème supprimé.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Le thème n’a pas pu être supprimé.");
    } finally {
      setSaving(false);
    }
  }

  async function archive(theme: Theme) {
    if (!window.confirm("Masquer ce thème ?")) return;
    setSaving(true);
    try {
      await responseJson(await fetch(`/api/admin/wedding-themes/${theme.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      }));
      await load();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Le thème n’a pas pu être masqué.");
    } finally {
      setSaving(false);
    }
  }

  async function move(from: number, to: number) {
    if (from === to) return;
    const reordered = [...sorted];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    setThemes(reordered.map((theme, display_order) => ({ ...theme, display_order })));
    setSaving(true);
    try {
      await Promise.all(reordered.map((theme, display_order) =>
        fetch(`/api/admin/wedding-themes/${theme.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayOrder: display_order }),
        }),
      ));
      setMessage("Ordre des thèmes enregistré.");
    } catch {
      setError("Le nouvel ordre n’a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  }

  if (!owner || !editing) return null;

  return (
    <section className="owner-dynamic-manager">
      <div className="owner-dynamic-heading">
        <div><span className="eyebrow">Gestion des mariages</span><h2>Thèmes de mariage</h2></div>
        <button onClick={openCreate} type="button"><Plus size={14} /> Ajouter un thème</button>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="quote-error" role="alert">{error}</p>}
      <div className="owner-dynamic-list">
        {sorted.map((theme, index) => (
          <article
            draggable
            key={theme.id}
            onDragStart={() => setDragIndex(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => { if (dragIndex !== null) void move(dragIndex, index); setDragIndex(null); }}
          >
            <GripVertical size={15} />
            <div><strong>{theme.name}</strong><small>{theme.status === "published" ? "Publié" : theme.status === "archived" ? "Masqué" : "Brouillon"} · {(theme.gallery_media ?? []).length} photos</small></div>
            <button onClick={() => openEdit(theme)} type="button">Modifier</button>
            <button onClick={() => void archive(theme)} type="button">Masquer</button>
            <button className="owner-danger" disabled={saving} onClick={() => void remove(theme)} type="button"><Trash2 size={14} /></button>
          </article>
        ))}
      </div>
      {editor && (
        <div className="owner-dynamic-modal" role="dialog" aria-modal="true" aria-label="Modifier un thème">
          <form onSubmit={save}>
            <h3>{creating ? "Nouveau thème" : "Modifier le thème"}</h3>
            <label>Nom<input required maxLength={160} value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} /></label>
            <label>Titre<input required maxLength={200} value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} /></label>
            <label>Description<textarea maxLength={3000} rows={4} value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} /></label>
            <label>Photo de couverture<select value={editor.cover_media_id ?? ""} onChange={(event) => setEditor({ ...editor, cover_media_id: event.target.value || null })}>
              <option value="">Aucune image</option>
              {media.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select></label>
            <label>Photos de la galerie
              <div className="owner-media-picker">
                {media.map((item) => (
                  <label key={item.id}>
                    <input type="checkbox" checked={selectedMediaIds.includes(item.id)} onChange={(event) => setSelectedMediaIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />
                    <span>{item.title}</span>
                  </label>
                ))}
              </div>
            </label>
            <label>Statut<select value={editor.status} onChange={(event) => setEditor({ ...editor, status: event.target.value as Theme["status"] })}>
              <option value="draft">Brouillon</option><option value="published">Publié</option><option value="archived">Masqué</option>
            </select></label>
            <div className="owner-dynamic-actions"><button type="button" onClick={() => { setEditor(null); setCreating(false); }}>Annuler</button><button disabled={saving} type="submit">{saving ? "Enregistrement…" : "Enregistrer"}</button></div>
          </form>
        </div>
      )}
    </section>
  );
}
