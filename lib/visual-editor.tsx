"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { homeContent } from "@/lib/data";

export type HomeContent = typeof homeContent;

type VisualEditorContextValue = {
  owner: boolean;
  editing: boolean;
  preview: boolean;
  dirty: boolean;
  saving: boolean;
  error: string | null;
  message: string | null;
  homeDraft: HomeContent;
  setEditing: (value: boolean) => void;
  setPreview: (value: boolean) => void;
  setHomeField: (field: keyof HomeContent, value: string | string[], index?: number) => void;
  saveDraft: () => Promise<boolean>;
  publish: () => Promise<boolean>;
  cancel: () => Promise<void>;
};

const VisualEditorContext = createContext<VisualEditorContextValue | null>(null);

function isHomeContent(value: unknown): value is HomeContent {
  if (!value || typeof value !== "object") return false;
  const content = value as Record<string, unknown>;
  return (
    ["eyebrow", "title", "titleAccent", "intro", "description", "introductionTitle", "introductionAccent"]
      .every((field) => typeof content[field] === "string") &&
    Array.isArray(content.introduction) &&
    content.introduction.length === 3 &&
    content.introduction.every((paragraph) => typeof paragraph === "string")
  );
}

export function VisualEditorProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState(false);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [homeDraft, setHomeDraft] = useState<HomeContent>(homeContent);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((response) => {
        if (active) setOwner(response.ok);
      })
      .catch(() => {
        if (active) setOwner(false);
      });
    fetch("/api/site-content", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok && isHomeContent(result.homeContent) && active) setHomeDraft(result.homeContent);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function protect(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  const setHomeField = useCallback((field: keyof HomeContent, value: string | string[], index?: number) => {
    setHomeDraft((current) => {
      if (field === "introduction" && typeof value === "string" && typeof index === "number") {
        return { ...current, introduction: current.introduction.map((item, itemIndex) => itemIndex === index ? value : item) };
      }
      return { ...current, [field]: value } as HomeContent;
    });
    setDirty(true);
    setMessage(null);
  }, []);

  const saveDraft = useCallback(async () => {
    if (!owner) return false;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeContent: homeDraft, action: "save" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Le brouillon n’a pas pu être enregistré.");
      setDirty(false);
      setMessage("Brouillon enregistré.");
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Le brouillon n’a pas pu être enregistré.");
      return false;
    } finally {
      setSaving(false);
    }
  }, [homeDraft, owner]);

  const publish = useCallback(async () => {
    if (!owner) return false;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeContent: homeDraft, action: "publish" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "La publication a échoué.");
      setDirty(false);
      setMessage("Modifications publiées.");
      return true;
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "La publication a échoué.");
      return false;
    } finally {
      setSaving(false);
    }
  }, [homeDraft, owner]);

  const cancel = useCallback(async () => {
    if (dirty && !window.confirm("Annuler toutes les modifications non enregistrées ?")) return;
    try {
      const response = await fetch("/api/admin/content", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && isHomeContent(result.homeContent)) setHomeDraft(result.homeContent);
      else setHomeDraft(homeContent);
    } catch {
      setHomeDraft(homeContent);
    }
    setDirty(false);
  }, [dirty]);

  const value = useMemo(() => ({
    owner,
    editing,
    preview,
    dirty,
    saving,
    error,
    message,
    homeDraft,
    setEditing,
    setPreview,
    setHomeField,
    saveDraft,
    publish,
    cancel,
  }), [owner, editing, preview, dirty, saving, error, message, homeDraft, setHomeField, saveDraft, publish, cancel]);

  return <VisualEditorContext.Provider value={value}>{children}</VisualEditorContext.Provider>;
}

export function useVisualEditor(): VisualEditorContextValue {
  const context = useContext(VisualEditorContext);
  if (!context) throw new Error("useVisualEditor doit être utilisé dans VisualEditorProvider.");
  return context;
}
