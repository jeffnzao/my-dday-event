"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ArrowDown, ArrowUp, Check, ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import type { ProductImage } from "@/lib/catalog/types";

type MediaAsset = {
  id: string;
  title: string;
  alt_text: string;
  src: string;
  usage_count?: number;
};

type PendingImage = {
  file: File;
  preview: string;
  alt: string;
  target: "primary" | number | "new";
};

type PendingBatchItem = {
  file: File;
  preview: string;
  alt: string;
};

type Props = {
  primaryImage: ProductImage;
  gallery: ProductImage[];
  onPrimaryChange: (image: ProductImage) => void;
  onGalleryChange: (gallery: ProductImage[]) => void;
};

async function readResponse(response: Response) {
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "L’image n’a pas pu être enregistrée.");
  return body as { media: MediaAsset };
}

export function OwnerImageManager({ primaryImage, gallery, onPrimaryChange, onGalleryChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const batchPreviewRef = useRef<PendingBatchItem[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTarget, setLibraryTarget] = useState<"primary" | number | "new">("new");
  const [pending, setPending] = useState<PendingImage | null>(null);
  const [pendingBatch, setPendingBatch] = useState<PendingBatchItem[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploading = progress !== null;

  useEffect(() => {
    batchPreviewRef.current = pendingBatch;
  }, [pendingBatch]);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    batchPreviewRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
  }, []);

  async function loadMedia() {
    try {
      const response = await fetch("/api/admin/media-library", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "La médiathèque n’a pas pu être chargée.");
      setMedia(result.media ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "La médiathèque n’a pas pu être chargée.");
    }
  }

  function chooseFile(file: File | undefined, target: PendingImage["target"]) {
    if (uploading) return;
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
      setError("Choisissez une image JPG, PNG, WebP ou AVIF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("L’image dépasse la limite de 10 Mo.");
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const preview = URL.createObjectURL(file);
    previewRef.current = preview;
    setPending({
      file,
      preview,
      alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
      target,
    });
    setError(null);
    setMessage(null);
  }

  function inputFile(event: ChangeEvent<HTMLInputElement>) {
    chooseFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function chooseFiles(files: File[]) {
    if (uploading) return;
    const availableSlots = Math.max(0, 12 - gallery.length);
    const valid = files.filter((file) =>
      ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) &&
      file.size <= 10 * 1024 * 1024,
    ).slice(0, availableSlots);
    if (valid.length !== files.length) {
      setError("Certaines images ont été ignorées : format/taille invalide ou limite de 12 photos atteinte.");
    } else {
      setError(null);
    }
    pendingBatch.forEach((item) => URL.revokeObjectURL(item.preview));
    setPendingBatch(valid.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    })));
  }

  function requestFile(target: PendingImage["target"]) {
    if (uploading) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/avif";
    input.onchange = () => chooseFile(input.files?.[0], target);
    input.click();
  }

  function replaceTarget(image: ProductImage) {
    if (!pending) return;
    if (pending.target === "primary") {
      onPrimaryChange(image);
    } else if (typeof pending.target === "number") {
      onGalleryChange(gallery.map((item, index) => index === pending.target ? image : item));
    } else {
      onGalleryChange([...gallery, image]);
    }
  }

  async function uploadPending() {
    if (!pending) return;
    setProgress(0);
    setError(null);
    setMessage(null);
    const form = new FormData();
    form.set("file", pending.file);
    form.set("title", pending.file.name.replace(/\.[^.]+$/, ""));
    form.set("altText", pending.alt);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media-library");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = async () => {
      try {
        const response = new Response(xhr.responseText, { status: xhr.status, headers: { "Content-Type": "application/json" } });
        const result = await readResponse(response);
        const image = { src: result.media.src, alt: pending.alt || result.media.alt_text || result.media.title, isPlaceholder: false };
        replaceTarget(image);
        setMessage("Image téléversée et ajoutée. Enregistrez les modifications du produit.");
        URL.revokeObjectURL(pending.preview);
        previewRef.current = null;
        setPending(null);
        setProgress(null);
        await loadMedia();
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "Le téléversement a échoué.");
        setProgress(null);
      }

    };
    xhr.onerror = () => {
      setError("La connexion au stockage a échoué. Réessayez.");
      setProgress(null);
    };
    xhr.send(form);
  }

  async function uploadBatch() {
    if (!pendingBatch.length) return;
    setProgress(0);
    setError(null);
    const uploaded: ProductImage[] = [];
    for (let index = 0; index < pendingBatch.length; index += 1) {
      const item = pendingBatch[index];
      const form = new FormData();
      form.set("file", item.file);
      form.set("title", item.file.name.replace(/\.[^.]+$/, ""));
      form.set("altText", item.alt);
      const response = await fetch("/api/admin/media-library", { method: "POST", body: form });
      try {
        const result = await readResponse(response);
        uploaded.push({
          src: result.media.src,
          alt: item.alt || result.media.alt_text || result.media.title,
          isPlaceholder: false,
        });
      } catch (uploadError) {
        if (uploaded.length) {
          onGalleryChange([...gallery, ...uploaded]);
          setMessage(`${uploaded.length} image${uploaded.length > 1 ? "s" : ""} téléversée${uploaded.length > 1 ? "s" : ""} avant l’échec. Enregistrez le produit pour conserver les associations réussies.`);
        }
        pendingBatch.forEach((pendingItem) => URL.revokeObjectURL(pendingItem.preview));
        setPendingBatch([]);
        setProgress(null);
        setError(uploadError instanceof Error ? uploadError.message : "Le téléversement multiple a échoué.");
        return;
      }
      setProgress(Math.round(((index + 1) / pendingBatch.length) * 100));
    }
    onGalleryChange([...gallery, ...uploaded]);
    pendingBatch.forEach((item) => URL.revokeObjectURL(item.preview));
    setPendingBatch([]);
    setProgress(null);
    setMessage(`${uploaded.length} image${uploaded.length > 1 ? "s" : ""} téléversée${uploaded.length > 1 ? "s" : ""}. Enregistrez les modifications du produit.`);
    await loadMedia();
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFiles(Array.from(event.dataTransfer.files));
  }

  function move(index: number, offset: number) {
    if (uploading) return;
    const target = index + offset;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    [next[index], next[target]] = [next[target], next[index]];
    onGalleryChange(next);
  }

  function removeGallery(index: number) {
    if (uploading) return;
    if (!window.confirm("Retirer cette image de la galerie ? Le fichier restera disponible dans la médiathèque.")) return;
    onGalleryChange(gallery.filter((_, itemIndex) => itemIndex !== index));
  }

  function openLibrary(target: "primary" | number | "new") {
    if (uploading) return;
    setLibraryTarget(target);
    setLibraryOpen(true);
    setError(null);
    void loadMedia();
  }

  function reuse(asset: MediaAsset) {
    if (uploading) return;
    const image = { src: asset.src, alt: asset.alt_text || asset.title, isPlaceholder: false };
    if (libraryTarget === "primary") onPrimaryChange(image);
    else if (typeof libraryTarget === "number") {
      onGalleryChange(gallery.map((item, index) => index === libraryTarget ? image : item));
    } else {
      onGalleryChange([...gallery, image]);
    }

    setLibraryOpen(false);
    setMessage("Image de la médiathèque sélectionnée. Enregistrez les modifications du produit.");
  }

  function makePrimary(index: number) {
    if (uploading) return;
    const nextPrimary = gallery[index];
    onGalleryChange(gallery.map((image, itemIndex) => itemIndex === index ? primaryImage : image));
    onPrimaryChange(nextPrimary);
    setMessage("Photo principale modifiée. Enregistrez les modifications du produit.");
  }

  return (
    <section className="admin-image-manager admin-wide" aria-labelledby="admin-image-manager-title">
      <div className="admin-image-manager-heading">
        <div><span className="eyebrow">Images du produit</span><h3 id="admin-image-manager-title">Gérer les photographies</h3></div>
        <button className="button" onClick={() => openLibrary("new")} type="button">Médiathèque existante</button>
      </div>
      <div className="admin-main-image">
        <img alt={primaryImage.alt || "Image principale du produit"} src={primaryImage.src} />
        <div>
          <strong>Image principale</strong>
          <label>Texte alternatif
            <input disabled={uploading} maxLength={250} value={primaryImage.alt} onChange={(event) => onPrimaryChange({ ...primaryImage, alt: event.target.value })} />
          </label>
          <div className="admin-image-actions">
            <button disabled={uploading} onClick={() => requestFile("primary")} type="button"><RefreshCw size={14} /> Remplacer</button>
            <button disabled={uploading} onClick={() => openLibrary("primary")} type="button"><ImagePlus size={14} /> Choisir</button>
          </div>
        </div>
      </div>
      <div
        className={`admin-image-dropzone${dragging ? " is-dragging" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={drop}
      >
        <Upload size={22} aria-hidden="true" />
        <strong>Glissez-déposez une image ici</strong>
        <span>JPG, PNG, WebP ou AVIF · 10 Mo maximum</span>
        <button disabled={uploading} onClick={() => inputRef.current?.click()} type="button">Parcourir mes fichiers</button>
        <input ref={inputRef} accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" multiple onChange={inputFile} type="file" />
      </div>
      {pending && (
        <div className="admin-image-pending">
          <img alt="Aperçu avant téléversement" src={pending.preview} />
          <div>
            <strong>Image prête à être téléversée</strong>
            <label>Texte alternatif<input maxLength={250} onChange={(event) => setPending({ ...pending, alt: event.target.value })} value={pending.alt} /></label>
            {progress !== null && <div className="admin-upload-progress"><span style={{ width: `${progress}%` }} /> <small>{progress}%</small></div>}
            <div className="admin-image-actions">
              <button className="button button-dark" disabled={uploading} onClick={() => void uploadPending()} type="button"><Check size={14} /> Téléverser</button>
              <button disabled={uploading} onClick={() => { URL.revokeObjectURL(pending.preview); previewRef.current = null; setPending(null); }} type="button">Annuler</button>
            </div>
          </div>
        </div>
      )}
      {pendingBatch.length > 0 && (
        <div className="admin-image-batch">
          <strong>{pendingBatch.length} image{pendingBatch.length > 1 ? "s" : ""} prête{pendingBatch.length > 1 ? "s" : ""} à être téléversée{pendingBatch.length > 1 ? "s" : ""}</strong>
          {pendingBatch.map((item, index) => (
            <article key={`${item.file.name}:${index}`}>
              <img alt={`Aperçu de ${item.file.name}`} src={item.preview} />
              <label>Texte alternatif
                <input
                  maxLength={250}
                  onChange={(event) => setPendingBatch((current) => current.map((candidate, itemIndex) =>
                    itemIndex === index ? { ...candidate, alt: event.target.value } : candidate))}
                  value={item.alt}
                />
              </label>
            </article>
          ))}
          {progress !== null && <div className="admin-upload-progress"><span style={{ width: `${progress}%` }} /> <small>{progress}%</small></div>}
          <div className="admin-image-actions">
            <button className="button button-dark" disabled={uploading} onClick={() => void uploadBatch()} type="button"><Check size={14} /> Téléverser la sélection</button>
            <button disabled={uploading} onClick={() => { pendingBatch.forEach((item) => URL.revokeObjectURL(item.preview)); setPendingBatch([]); }} type="button">Annuler</button>
          </div>
        </div>
      )}
      <div className="admin-image-gallery">
        {gallery.map((image, index) => (
          <article key={`${image.src}:${index}`}>
            <img alt={image.alt} src={image.src} />
            <label>Texte alternatif<input disabled={uploading} maxLength={250} value={image.alt} onChange={(event) => onGalleryChange(gallery.map((item, itemIndex) => itemIndex === index ? { ...item, alt: event.target.value } : item))} /></label>
            <div className="admin-image-actions">
              <button aria-label="Monter cette image" disabled={uploading || index === 0} onClick={() => move(index, -1)} type="button"><ArrowUp size={14} /></button>
              <button aria-label="Descendre cette image" disabled={uploading || index === gallery.length - 1} onClick={() => move(index, 1)} type="button"><ArrowDown size={14} /></button>
              <button disabled={uploading} onClick={() => makePrimary(index)} type="button">Définir comme photo principale</button>
              <button disabled={uploading} onClick={() => requestFile(index)} type="button"><RefreshCw size={14} /> Remplacer</button>
              <button disabled={uploading} onClick={() => openLibrary(index)} type="button"><ImagePlus size={14} /> Médiathèque</button>
              <button className="owner-danger" disabled={uploading} onClick={() => removeGallery(index)} type="button"><Trash2 size={14} /> Supprimer</button>
            </div>
          </article>
        ))}
        <button className="admin-add-image" disabled={uploading} onClick={() => openLibrary("new")} type="button"><ImagePlus size={20} /> Réutiliser une image</button>
      </div>
      {message && <p className="admin-message" role="status">{message}</p>}
      {error && <p className="quote-error" role="alert">{error}</p>}
      {libraryOpen && (
        <div className="admin-image-library" role="dialog" aria-modal="true" aria-label="Choisir une image">
          <header><strong>Médiathèque</strong><button aria-label="Fermer" onClick={() => setLibraryOpen(false)} type="button">×</button></header>
          <div>
            {media.map((asset) => (
              <button key={asset.id} onClick={() => reuse(asset)} type="button">
                <img alt={asset.alt_text || asset.title} src={asset.src} />
                <strong>{asset.title}</strong>
                <span>{asset.usage_count ? `Utilisée ${asset.usage_count} fois` : "Disponible"}</span>
              </button>
            ))}
            {!media.length && <p>Aucune image dans la médiathèque.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
