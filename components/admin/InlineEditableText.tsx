"use client";

import { useRef, type KeyboardEvent } from "react";
import { useVisualEditor } from "@/lib/visual-editor";
import type { HomeContent } from "@/lib/visual-editor";

type InlineEditableTextProps = {
  field: keyof HomeContent;
  value: string;
  className?: string;
  index?: number;
};

export function InlineEditableText({ field, value, className = "", index }: InlineEditableTextProps) {
  const { editing, setHomeField } = useVisualEditor();
  const elementRef = useRef<HTMLSpanElement>(null);

  function commit() {
    const next = elementRef.current?.textContent ?? "";
    if (next.trim() !== value) setHomeField(field, next.trim(), index);
  }

  function cancelKey(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === "Escape" && elementRef.current) {
      elementRef.current.textContent = value;
      elementRef.current.blur();
    }
  }

  return (
    <span
      className={`${className}${editing ? " owner-inline-editable" : ""}`}
      contentEditable={editing}
      suppressContentEditableWarning
      ref={elementRef}
      role={editing ? "textbox" : undefined}
      aria-label={editing ? "Texte modifiable" : undefined}
      onBlur={commit}
      onKeyDown={cancelKey}
    >
      {value}
    </span>
  );
}
