"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { homeContent } from "@/lib/data";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ownerAccessFromSession, type OwnerAccessState } from "@/lib/owner-access";

export type HomeContent = typeof homeContent;

type VisualEditorContextValue = {
  access: OwnerAccessState;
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
  clearOwnerAccess: () => void;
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
  const [access, setAccess] = useState<OwnerAccessState>("loading");
  const [editingState, setEditingState] = useState(false);
  const [previewState, setPreviewState] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [homeDraft, setHomeDraft] = useState<HomeContent>(homeContent);
  const owner = access === "owner";
  const editing = owner && editingState;
  const preview = owner && previewState;

  useEffect(() => {
    let active = true;
    let verification = 0;
    const verifyAccess = async () => {
      const currentVerification = ++verification;
      if (active) setAccess("loading");
      try {
        const response = await fetch("/api/admin/session", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (active && currentVerification === verification) {
          setAccess(ownerAccessFromSession(response.status, payload));
        }
      } catch {
        if (active && currentVerification === verification) setAccess("unauthenticated");
      }
    };
    void verifyAccess();
    const browserClient = createSupabaseBrowserClient();
    const { data: authListener } = browserClient?.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        verification += 1;
        setAccess("unauthenticated");
        setEditingState(false);
        setPreviewState(false);
        setDirty(false);
        return;
      }
      void verifyAccess();
    }) ?? { data: null };
    const onFocus = () => { void verifyAccess(); };
    window.addEventListener("focus", onFocus);
    fetch("/api/site-content", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok && isHomeContent(result.homeContent) && active) setHomeDraft(result.homeContent);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      authListener?.subscription.unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (owner) return;
    setEditingState(false);
    setPreviewState(false);
    setDirty(false);
  }, [owner]);

  useEffect(() => {
    if (!dirty) return;
    function protect(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  const setHomeField = useCallback((field: keyof HomeContent, value: string | string[], index?: number) => {
    if (!owner || !editing) return;
    setHomeDraft((current) => {
      if (field === "introduction" && typeof value === "string" && typeof index === "number") {
        return { ...current, introduction: current.introduction.map((item, itemIndex) => itemIndex === index ? value : item) };
      }
      return { ...current, [field]: value } as HomeContent;
    });
    setDirty(true);
    setMessage(null);
  }, [editing, owner]);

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
    if (!owner) return;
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
  }, [dirty, owner]);

  const setEditing = useCallback((value: boolean) => {
    if (!owner) return;
    setEditingState(value);
  }, [owner]);

  const setPreview = useCallback((value: boolean) => {
    if (!owner) return;
    setPreviewState(value);
  }, [owner]);

  const clearOwnerAccess = useCallback(() => {
    setAccess("unauthenticated");
    setEditingState(false);
    setPreviewState(false);
    setDirty(false);
  }, []);

  const value = useMemo(() => ({
    access,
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
    clearOwnerAccess,
  }), [access, owner, editing, preview, dirty, saving, error, message, homeDraft, setEditing, setPreview, setHomeField, saveDraft, publish, cancel, clearOwnerAccess]);

  return <VisualEditorContext.Provider value={value}>{children}</VisualEditorContext.Provider>;
}

export function useVisualEditor(): VisualEditorContextValue {
  const context = useContext(VisualEditorContext);
  if (!context) throw new Error("useVisualEditor doit être utilisé dans VisualEditorProvider.");
  return context;
}
