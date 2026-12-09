"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CampaignPresentation, type CampaignImage } from "./CampaignPresentation";
import { campaignIsCurrent, parseCampaign, type CampaignContent } from "@/lib/cms/campaigns";
import { useVisualEditor } from "@/lib/visual-editor";

const STORAGE_KEY = "dday-event.campaign-dismissed-at.v1";
type PublicCampaign = { id: string; content: CampaignContent; image: CampaignImage };

export function MarketingPopup() {
  const pathname = usePathname();
  const { access, editing, preview } = useVisualEditor();
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const eligible = (access === "unauthenticated" || (access === "loading" && open)) && !editing && !preview &&
    !pathname.startsWith("/espace-proprietaire") && pathname !== "/devis" && !pathname.startsWith("/devis/");

  useEffect(() => {
    setOpen(false);
    setCampaign(null);
    if (!eligible) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: PublicCampaign | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      if (!current) return;
      timer = setTimeout(() => {
        if (!active || !current || !campaignIsCurrent(current.content) || document.hidden) return;
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && (focused.isContentEditable || focused.matches("input, textarea, select") || focused.closest("form, dialog"))) return;
        try {
          const value = localStorage.getItem(STORAGE_KEY);
          const last = value ? Number(value) : 0;
          if (value && (!Number.isFinite(last) || last > Date.now())) return;
          if (last && Date.now() - last < current.content.frequencyDays * 86400000) return;
          if (last) localStorage.removeItem(STORAGE_KEY);
          previousFocus.current = focused instanceof HTMLElement ? focused : null;
          setOpen(true);
        } catch (error) {
          console.error("La fréquence de la campagne ne peut pas être vérifiée.", error);
        }
      }, current.content.delaySeconds * 1000);
    };
    const onActivity = () => { if (!dialogRef.current?.open) schedule(); };
    const onVisibility = () => { if (!document.hidden) schedule(); };
    const refresh = () => {
      void fetch("/api/public/campaign", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (!active) return;
        if (!result.campaign) {
          if (timer) clearTimeout(timer);
          current = null;
          setOpen(false);
          setCampaign(null);
          return;
        }
        const content = parseCampaign(result.campaign.content, true);
        if (!content || !campaignIsCurrent(content)) throw new Error("Campagne publique invalide.");
        const next = { id: result.campaign.id, content, image: result.campaign.image };
        if (JSON.stringify(current) === JSON.stringify(next)) return;
        current = next;
        setOpen(false);
        setCampaign(current);
        schedule();
      })
      .catch((error: unknown) => {
        console.error("Campagne marketing indisponible.", error);
        if (!active) return;
        if (timer) clearTimeout(timer);
        current = null;
        setOpen(false);
        setCampaign(null);
      });
    };
    refresh();
    const refreshTimer = setInterval(refresh, 60000);
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    window.addEventListener("scroll", onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("focusout", onActivity);
    return () => {
      active = false;
      clearInterval(refreshTimer);
      if (timer) clearTimeout(timer);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("focusout", onActivity);
    };
  }, [eligible, pathname]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open, campaign]);

  useEffect(() => {
    if (!open || !campaign?.content.endsAt) return;
    const remaining = Date.parse(campaign.content.endsAt) - Date.now();
    if (remaining > 2147483647) return;
    const timer = setTimeout(() => setOpen(false), Math.max(remaining, 0));
    return () => clearTimeout(timer);
  }, [open, campaign]);

  function dismiss() {
    try { localStorage.setItem(STORAGE_KEY, String(Date.now())); }
    catch (error) { console.error("La fermeture de la campagne ne peut pas être mémorisée.", error); }
    if (dialogRef.current?.open) dialogRef.current.close();
    setOpen(false);
    previousFocus.current?.focus();
  }

  if (!eligible || !campaign || !open) return null;
  return (
    <dialog
      ref={dialogRef}
      className="campaign-dialog"
      aria-labelledby="campaign-public-title"
      aria-describedby="campaign-public-description"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismiss(); }
      }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <button className="campaign-close" type="button" aria-label="Fermer la campagne" onClick={dismiss}>×</button>
      <CampaignPresentation content={campaign.content} image={campaign.image} onAction={dismiss} />
    </dialog>
  );
}
