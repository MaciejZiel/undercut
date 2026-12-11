"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export const primaryButton =
  "t-fast inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-fg hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "t-fast inline-flex items-center justify-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold text-fg hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-50";
export const dangerButton =
  "t-fast inline-flex items-center justify-center gap-2 rounded-full bg-danger px-5 py-2.5 text-sm font-bold text-bg hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";
export const inputClass =
  "w-full rounded-lg border border-transparent bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted focus-visible:border-accent disabled:opacity-60";

export function Field({
  label,
  error,
  hint,
  ...input
}: { label: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={[error ? errId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined}
        className={error ? inputClass.replace("border-transparent", "border-danger") : inputClass}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Inline message region. Errors use role=alert, success and info use role=status. */
export function Notice({
  tone = "error",
  children,
  className = "",
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
  className?: string;
}) {
  const color = tone === "error" ? "bg-danger/10 text-danger" : tone === "success" ? "bg-surface text-fg" : "bg-surface text-muted";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-sm ${color} ${className}`}>
      {children}
    </div>
  );
}

export function FormCard({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="display mb-6 text-4xl">{title}</h1>
      <div>{children}</div>
      {footer && <div className="mt-4 text-sm text-muted">{footer}</div>}
    </div>
  );
}
