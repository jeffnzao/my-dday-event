"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, LogOut, MonitorCog, Save } from "lucide-react";
import { useVisualEditor } from "@/lib/visual-editor";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function OwnerVisualToolbar() {
  const { access } = useVisualEditor();
  if (access !== "owner") return null;
  return <OwnerVisualToolbarPanel />;
}

function OwnerVisualToolbarPanel() {
  const router = useRouter();
  const { editing, preview, dirty, saving, error, message, setEditing, setPreview, saveDraft, publish, cancel, clearOwnerAccess } = useVisualEditor();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [media, setMedia] = useState<Array<{ id: string; title: string; alt_text: string; src: string; usage_count?: number }>>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaSrc, setMediaSrc] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaSearch, setMediaSearch] = useState("");

  async function openMediaLibrary() {
    setMediaOpen(true);
    setMediaError(null);
    try {
      const response = await fetch("/api/admin/media-library", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "La médiathèque n’a pas pu être chargée.");
      setMedia(result.media ?? []);
    } catch (loadError) {
      setMediaError(loadError instanceof Error ? loadError.message : "La médiathèque n’a pas pu être chargée.");
    }
  }

  async function addMedia() {
    setMediaError(null);
    try {
      const response = await fetch("/api/admin/media-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: mediaTitle, altText: mediaAlt, src: mediaSrc }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "La photo n’a pas pu être ajoutée.");
      setMedia((current) => [result.media, ...current]);
      setMediaTitle("");
      setMediaSrc("");
      setMediaAlt("");
    } catch (addError) {
      setMediaError(addError instanceof Error ? addError.message : "La photo n’a pas pu être ajoutée.");
    }
  }

  async function uploadMedia() {
    if (!mediaFile) return;
    setMediaError(null);
    const form = new FormData();
    form.set("file", mediaFile);
    form.set("title", mediaTitle.trim() || mediaFile.name.replace(/\.[^.]+$/, ""));
    form.set("altText", mediaAlt.trim());
    try {
      const response = await fetch("/api/admin/media-library", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Le téléversement a échoué.");
      setMedia((current) => [result.media, ...current]);
      setMediaFile(null);
      setMediaTitle("");
      setMediaAlt("");
    } catch (uploadError) {
      setMediaError(uploadError instanceof Error ? uploadError.message : "Le téléversement a échoué.");
    }
  }

  async function deleteMedia(id: string) {
    if (!window.confirm("Supprimer cette image ? Elle doit être retirée des pages qui l’utilisent.")) return;
    try {
      const response = await fetch(`/api/admin/media-library/${id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "L’image n’a pas pu être supprimée.");
      setMedia((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setMediaError(deleteError instanceof Error ? deleteError.message : "L’image n’a pas pu être supprimée.");
    }
  }

  async function logout() {
    setLogoutError(null);
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setLogoutError("La déconnexion n’a pas pu être effectuée.");
        return;
      }
    }
    clearOwnerAccess();
    router.replace("/espace-proprietaire/connexion");
    router.refresh();
  }

  return (
    <aside className="owner-visual-toolbar" aria-label="Outils d’édition du site">
      <div className="owner-visual-status">
        <MonitorCog size={17} aria-hidden="true" />
        <span>{dirty ? "Modifications non enregistrées" : "Enregistré"}</span>
      </div>
      <label className="owner-visual-mode">
        <span>Mode édition</span>
        <input checked={editing} onChange={(event) => { setEditing(event.target.checked); setPreview(false); }} type="checkbox" />
      </label>
      <button disabled={!editing || saving} onClick={() => setPreview(!preview)} type="button"><Eye size={15} /> Prévisualiser</button>
      <button disabled={!editing || saving} onClick={() => void saveDraft()} type="button"><Save size={15} /> Enregistrer</button>
      <button className="owner-visual-publish" disabled={!editing || saving} onClick={() => void publish()} type="button">Publier</button>
      <button disabled={!dirty || saving} onClick={() => void cancel()} type="button">Annuler</button>
      <button disabled={!editing} onClick={() => void openMediaLibrary()} type="button">Médiathèque</button>
      <button onClick={() => router.push("/espace-proprietaire")} type="button">Administration</button>
      <button aria-label="Se déconnecter" onClick={() => void logout()} type="button"><LogOut size={15} /></button>
      {(message || error || logoutError) && <span className={error || logoutError ? "owner-visual-error" : "owner-visual-message"}>{error ?? logoutError ?? message}</span>}
      {mediaOpen && (
        <div className="owner-media-library-modal" role="dialog" aria-modal="true" aria-label="Médiathèque">
          <header><strong>Médiathèque</strong><button onClick={() => setMediaOpen(false)} type="button">×</button></header>
          <div className="owner-media-library-add">
            <label>Titre<input value={mediaTitle} onChange={(event) => setMediaTitle(event.target.value)} /></label>
            <label>URL ou chemin<input value={mediaSrc} placeholder="/images/... ou https://..." onChange={(event) => setMediaSrc(event.target.value)} /></label>
            <label>Texte alternatif<input value={mediaAlt} onChange={(event) => setMediaAlt(event.target.value)} /></label>
            <button disabled={!mediaTitle.trim() || !mediaSrc.trim()} onClick={() => void addMedia()} type="button">Ajouter</button>
            <label>Importer une image<input accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setMediaFile(event.target.files?.[0] ?? null)} type="file" /></label>
            <button disabled={!mediaFile} onClick={() => void uploadMedia()} type="button">Téléverser</button>
          </div>
          <label className="owner-media-search">Rechercher<input placeholder="Titre de l’image" value={mediaSearch} onChange={(event) => setMediaSearch(event.target.value)} /></label>
          {mediaError && <p className="quote-error" role="alert">{mediaError}</p>}
          <div className="owner-media-library-grid">
            {media.filter((item) => item.title.toLocaleLowerCase("fr").includes(mediaSearch.trim().toLocaleLowerCase("fr"))).map((item) => (
              <article key={item.id}>
                <img alt={item.alt_text || item.title} src={item.src} />
                <strong>{item.title}</strong>
                <small>{item.usage_count ? `Utilisée ${item.usage_count} fois` : "Non utilisée"}</small>
                <button disabled={Boolean(item.usage_count)} onClick={() => void deleteMedia(item.id)} type="button">Supprimer</button>
              </article>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
