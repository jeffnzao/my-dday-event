"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ProductImage } from "@/lib/catalog/types";

type Props = {
  images: ProductImage[];
  productName: string;
  initialIndex?: number;
  onClose: () => void;
};

export function ProductGalleryDialog({ images, productName, initialIndex = 0, onClose }: Props) {
  const [activeIndex, setActiveIndex] = useState(Math.min(initialIndex, Math.max(images.length - 1, 0)));
  const touchStart = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const previous = () => setActiveIndex((current) => (current - 1 + images.length) % images.length);
  const next = () => setActiveIndex((current) => (current + 1) % images.length);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && images.length > 1) previous();
      if (event.key === "ArrowRight" && images.length > 1) next();
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [images.length, onClose]);

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(distance) < 45 || images.length < 2) return;
    if (distance > 0) previous();
    else next();
  }

  const active = images[activeIndex];
  return (
    <div
      aria-label={`Galerie de ${productName}`}
      aria-modal="true"
      className="product-gallery-dialog"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      role="dialog"
      ref={dialogRef}
    >
      <button aria-label="Fermer la galerie" className="product-gallery-close" onClick={onClose} ref={closeRef} type="button">
        <X size={22} />
      </button>
      <div
        className="product-gallery-stage"
        onTouchEnd={onTouchEnd}
        onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      >
        {images.length > 1 && <button aria-label="Photo précédente" className="product-gallery-arrow is-previous" onClick={previous} type="button"><ChevronLeft /></button>}
        <figure>
          <img alt={active.alt || productName} src={active.src} />
          <figcaption>{active.alt || productName}</figcaption>
        </figure>
        {images.length > 1 && <button aria-label="Photo suivante" className="product-gallery-arrow is-next" onClick={next} type="button"><ChevronRight /></button>}
      </div>
      <div className="product-gallery-footer">
        <span aria-live="polite">Photo {activeIndex + 1} sur {images.length}</span>
        {images.length > 1 && (
          <div className="product-gallery-thumbnails">
            {images.map((image, index) => (
              <button
                aria-label={`Afficher la photo ${index + 1}`}
                aria-pressed={index === activeIndex}
                key={`${image.src}:${index}`}
                onClick={() => setActiveIndex(index)}
                type="button"
              >
                <img alt="" src={image.src} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
