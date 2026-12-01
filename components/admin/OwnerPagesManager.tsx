"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from "lucide-react";
import { CmsPageRenderer } from "@/components/cms/CmsPageRenderer";
import { pageSectionTypes, type CmsPage, type CmsPageContent, type PageSection } from "@/lib/cms/pages";

type MediaAsset = { id: string; title: string; src: string };

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Une erreur est survenue.");
  return body as T;
}

function newSection(type: PageSection["type"]): PageSection {
  return {
    id: crypto.randomUUID(),
    type,
    title: "",
    text: "",
    imageSrc: "",
    imageAlt: "",
    buttonLabel: "",
    buttonHref: "",
  };
}

function normalizedContent(page: CmsPage): CmsPageContent {
  return {
    title: page.draft_content?.title || page.title,
    sections: Array.isArray(page.draft_content?.sections) ? page.draft_content.sections : [],
  };
}

export function OwnerPagesManager() {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [editor, setEditor] = useState<CmsPage | null>(null);
  const [content, setContent] = useState<CmsPageContent | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [pageResult, mediaResult] = await Promise.all([
        responseJson<{ pages: CmsPage[] }>(await fetch("/api/admin/pages", { cache: "no-store" })),
        responseJson<{ media: MediaAsset[] }>(await fetch("/api/admin/media-library", { cache: "no-store" })),
      ]);
      setPages(pageResult.pages);
      setMedia(mediaResult.media);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Les pages n’ont pas pu être chargées.");
    }
  }

  useEffect(() => { void load(); }, []);

  function openPage(page: CmsPage) {
    setEditor(page);
    setContent(normalizedContent(page));
    setPreview(false);
  }

  async function createPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await responseJson<{ page: CmsPage }>(await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, slug: newSlug }),
      }));
      setNewTitle("");
      setNewSlug("");
      await load();
      openPage(result.page);
      setMessage("Page créée en brouillon.");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "La page n’a pas pu être créée.");
    } finally {
      setSaving(false);
    }
  }

  async function savePage(action: "save" | "publish" | "unpublish") {
    if (!editor || !content) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result = await responseJson<{ page: CmsPage }>(await fetch(`/api/admin/pages/${editor.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, action }),
      }));
      setEditor(result.page);
      setContent(normalizedContent(result.page));
      setMessage(action === "publish" ? "Page publiée." : action === "unpublish" ? "Page dépubliée." : "Brouillon enregistré.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "La page n’a pas pu être enregistrée.");
    } finally {
      setSaving(false);
    }
  }

  async function removePage(page: CmsPage) {
    if (!window.confirm(`Supprimer définitivement « ${page.title} » ?`)) return;
    await responseJson(await fetch(`/api/admin/pages/${page.id}`, { method: "DELETE" }));
    if (editor?.id === page.id) { setEditor(null); setContent(null); }
    await load();
  }

  function updateSection(id: string, patch: Partial<PageSection>) {
    setContent((current) => current ? {
      ...current,
      sections: current.sections.map((section) => section.id === id ? { ...section, ...patch } : section),
    } : current);
  }

  function moveSection(index: number, offset: number) {
    setContent((current) => {
      if (!current) return current;
      const sections = [...current.sections];
      const target = index + offset;
      if (target < 0 || target >= sections.length) return current;
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
  }

  const templates = useMemo(() => pageSectionTypes, []);

  return (
    <section className="owner-pages-manager">
      <div className="owner-dynamic-heading"><div><span className="eyebrow">Pages du site</span><h2>Constructeur de pages</h2></div></div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="quote-error" role="alert">{error}</p>}
      <form className="owner-page-create" onSubmit={createPage}>
        <label>Titre de la page<input required maxLength={200} value={newTitle} onChange={(event) => setNewTitle(event.target.value)} /></label>
        <label>Adresse souhaitée<input required maxLength={100} pattern="[a-z0-9-]+" placeholder="ma-nouvelle-page" value={newSlug} onChange={(event) => setNewSlug(event.target.value.toLowerCase())} /></label>
        <button className="button button-dark" disabled={saving} type="submit"><Plus size={15} /> Créer une page</button>
      </form>
      <div className="owner-dynamic-list">
        {pages.map((page) => (
          <article key={page.id}>
            <div><strong>{page.title}</strong><small>/{page.id} · {page.status === "published" ? "Publié" : "Brouillon"}</small></div>
            <button onClick={() => openPage(page)} type="button">Modifier</button>
            {page.status === "published" && <Link href={`/${page.id}`} target="_blank">Voir</Link>}
            <button className="owner-danger" onClick={() => void removePage(page)} type="button"><Trash2 size={14} /></button>
          </article>
        ))}
      </div>
      {editor && content && (
        <div className="owner-dynamic-modal" role="dialog" aria-modal="true" aria-label={`Modifier ${editor.title}`}>
          <div className="owner-page-editor">
            <header><h3>Modifier /{editor.id}</h3><button onClick={() => setEditor(null)} type="button">Fermer</button></header>
            <label>Titre<input required maxLength={200} value={content.title} onChange={(event) => setContent({ ...content, title: event.target.value })} /></label>
            <div className="owner-page-section-add">
              <span>Ajouter une section</span>
              {templates.map((template) => (
                <button key={template.value} onClick={() => setContent({ ...content, sections: [...content.sections, newSection(template.value)] })} type="button">
                  <Plus size={13} /> {template.label}
                </button>
              ))}
            </div>
            {content.sections.map((section, index) => (
              <article className="owner-page-section" key={section.id}>
                <header>
                  <strong>{pageSectionTypes.find((item) => item.value === section.type)?.label}</strong>
                  <button aria-label="Monter la section" disabled={index === 0} onClick={() => moveSection(index, -1)} type="button"><ArrowUp size={14} /></button>
                  <button aria-label="Descendre la section" disabled={index === content.sections.length - 1} onClick={() => moveSection(index, 1)} type="button"><ArrowDown size={14} /></button>
                  <button className="owner-danger" onClick={() => setContent({ ...content, sections: content.sections.filter((item) => item.id !== section.id) })} type="button"><Trash2 size={14} /></button>
                </header>
                <label>Titre<textarea maxLength={300} rows={2} value={section.title} onChange={(event) => updateSection(section.id, { title: event.target.value })} /></label>
                <label>Texte<textarea maxLength={5000} rows={4} value={section.text} onChange={(event) => updateSection(section.id, { text: event.target.value })} /></label>
                <label>Image<select value={section.imageSrc} onChange={(event) => updateSection(section.id, { imageSrc: event.target.value })}>
                  <option value="">Aucune image</option>
                  {media.map((item) => <option key={item.id} value={item.src}>{item.title}</option>)}
                </select></label>
                <label>Texte alternatif<input maxLength={300} value={section.imageAlt} onChange={(event) => updateSection(section.id, { imageAlt: event.target.value })} /></label>
                {section.type === "cta" && (
                  <>
                    <label>Texte du bouton<input maxLength={100} value={section.buttonLabel} onChange={(event) => updateSection(section.id, { buttonLabel: event.target.value })} /></label>
                    <label>Lien du bouton<input maxLength={500} placeholder="/devis" value={section.buttonHref} onChange={(event) => updateSection(section.id, { buttonHref: event.target.value })} /></label>
                  </>
                )}
              </article>
            ))}
            <div className="owner-dynamic-actions">
              <button onClick={() => setPreview(true)} type="button"><Eye size={14} /> Prévisualiser</button>
              <button disabled={saving} onClick={() => void savePage("save")} type="button">Enregistrer</button>
              <button disabled={saving || !content.sections.length} onClick={() => void savePage("publish")} type="button">Publier</button>
              <button disabled={saving || editor.status !== "published"} onClick={() => void savePage("unpublish")} type="button">Dépublier</button>
            </div>
          </div>
          {preview && (
            <div className="owner-page-preview">
              <header><strong>Prévisualisation</strong><button onClick={() => setPreview(false)} type="button">Fermer</button></header>
              <CmsPageRenderer content={content} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
