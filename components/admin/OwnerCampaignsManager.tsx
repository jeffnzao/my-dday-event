"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CampaignPresentation, type CampaignImage } from "@/components/campaign/CampaignPresentation";
import { emptyCampaign, type Campaign, type CampaignContent } from "@/lib/cms/campaigns";

type Media = { id: string; title: string; alt_text: string; src: string; mime_type: string | null; status: string };

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Une erreur est survenue.");
  return body as T;
}

function localDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function OwnerCampaignsManager() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [id, setId] = useState<string | null>(null);
  const [content, setContent] = useState<CampaignContent>(emptyCampaign);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const [campaignResult, mediaResult] = await Promise.all([
      responseJson<{ campaigns: Campaign[] }>(await fetch("/api/admin/campaigns", { cache: "no-store" })),
      responseJson<{ media: Media[] }>(await fetch("/api/admin/media-library", { cache: "no-store" })),
    ]);
    setCampaigns(campaignResult.campaigns);
    setMedia(mediaResult.media.filter((item) => item.status === "published" && (!item.mime_type || item.mime_type.startsWith("image/"))));
  }
  useEffect(() => { void load().catch((err: unknown) => setError(err instanceof Error ? err.message : "Chargement impossible.")); }, []);

  function update<K extends keyof CampaignContent>(key: K, value: CampaignContent[K]) {
    setContent((current) => ({ ...current, [key]: value }));
  }
  async function save(action: "save" | "publish" | "disable") {
    setSaving(true); setMessage(null); setError(null);
    try {
      const result = await responseJson<{ campaign: Campaign }>(await fetch("/api/admin/campaigns", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, content, action }),
      }));
      setId(result.campaign.id);
      if (action === "disable") update("enabled", false);
      else setContent(result.campaign.draft_content);
      await load();
      setMessage(action === "publish" ? "Campagne publiée." : action === "disable" ? "Campagne désactivée." : "Brouillon enregistré.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "L’enregistrement a échoué.");
    } finally { setSaving(false); }
  }
  async function upload() {
    if (!file) return;
    setSaving(true); setError(null); setMessage(null);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("title", file.name.replace(/\.[^.]+$/, ""));
      form.set("altText", file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      const result = await responseJson<{ media: Media }>(await fetch("/api/admin/media-library", { method: "POST", body: form }));
      setFile(null);
      await load();
      update("mediaId", result.media.id);
      setMessage("Image ajoutée à la médiathèque. Enregistrez la campagne.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le téléversement a échoué.");
    } finally { setSaving(false); }
  }
  const selectedMedia = media.find((item) => item.id === content.mediaId);
  const image: CampaignImage = selectedMedia ? { src: selectedMedia.src, alt: selectedMedia.alt_text || selectedMedia.title } : null;

  return (
    <section className="campaign-admin">
      <header><span className="eyebrow">Communication</span><h2>Campagnes marketing</h2>
        <p>Une seule campagne éligible s’affiche : la priorité la plus élevée l’emporte, puis l’identifiant départage les égalités.</p></header>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="quote-error" role="alert">{error}</p>}
      <div className="campaign-admin-list">
        <button type="button" onClick={() => { setId(null); setContent(emptyCampaign); setPreview(false); setMessage(null); }}>Nouvelle campagne</button>
        {campaigns.map((campaign) => <button type="button" key={campaign.id} onClick={() => {
          setId(campaign.id); setContent(campaign.draft_content); setPreview(false); setMessage(null);
        }}>{campaign.draft_content.title || "Sans titre"} · {campaign.enabled ? "Activée" : campaign.published_content ? "Désactivée" : "Brouillon"}</button>)}
      </div>
      <form className="campaign-editor" onSubmit={(event: FormEvent) => { event.preventDefault(); void save("save"); }}>
        <h3>{id ? "Modifier la campagne" : "Nouvelle campagne"}</h3>
        <label className="campaign-checkbox"><input type="checkbox" checked={content.enabled} onChange={(event) => update("enabled", event.target.checked)} /> Activer à la publication</label>
        <label>Titre<input maxLength={160} value={content.title} onChange={(event) => update("title", event.target.value)} /></label>
        <label>Sous-titre<input maxLength={200} value={content.subtitle} onChange={(event) => update("subtitle", event.target.value)} /></label>
        <label>Description<textarea maxLength={1200} rows={4} value={content.description} onChange={(event) => update("description", event.target.value)} /></label>
        <label>Texte du bouton<input maxLength={80} value={content.buttonLabel} onChange={(event) => update("buttonLabel", event.target.value)} /></label>
        <label>Destination interne ou HTTPS<input maxLength={500} placeholder="/devis" value={content.destination} onChange={(event) => update("destination", event.target.value)} /></label>
        <label>Format<select value={content.format} onChange={(event) => update("format", event.target.value === "visual" ? "visual" : "compact")}><option value="compact">Compact</option><option value="visual">Avec photographie</option></select></label>
        <label>Image de la médiathèque<select value={content.mediaId ?? ""} onChange={(event) => update("mediaId", event.target.value || null)}><option value="">Aucune image</option>{media.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>
        <div className="campaign-upload"><label>Téléverser une photo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label><button type="button" disabled={!file || saving} onClick={() => void upload()}>Ajouter à la médiathèque</button></div>
        <div className="campaign-field-row">
          <label>Délai en secondes<input type="number" min={1} max={300} value={content.delaySeconds} onChange={(event) => update("delaySeconds", Number(event.target.value))} /></label>
          <label>Fréquence en jours<input type="number" min={1} max={365} value={content.frequencyDays} onChange={(event) => update("frequencyDays", Number(event.target.value))} /></label>
          <label>Priorité<input type="number" min={-1000} max={1000} value={content.priority} onChange={(event) => update("priority", Number(event.target.value))} /></label>
        </div>
        <div className="campaign-field-row">
          <label>Début (heure locale)<input type="datetime-local" value={localDate(content.startsAt)} onChange={(event) => update("startsAt", event.target.value ? new Date(event.target.value).toISOString() : null)} /></label>
          <label>Fin (heure locale)<input type="datetime-local" value={localDate(content.endsAt)} onChange={(event) => update("endsAt", event.target.value ? new Date(event.target.value).toISOString() : null)} /></label>
        </div>
        <div className="campaign-actions">
          <button type="submit" className="button" disabled={saving}>Enregistrer le brouillon</button>
          <button type="button" className="button button-dark" disabled={saving} onClick={() => void save("publish")}>Publier</button>
          <button type="button" className="button" disabled={!id || saving} onClick={() => void save("disable")}>Désactiver</button>
          <button type="button" className="button" onClick={() => setPreview(!preview)}>{preview ? "Masquer l’aperçu" : "Aperçu"}</button>
        </div>
      </form>
      {preview && <section className="campaign-preview" aria-label="Aperçu de la campagne"><h3>Aperçu du brouillon</h3><CampaignPresentation content={content} image={image} preview /></section>}
    </section>
  );
}
