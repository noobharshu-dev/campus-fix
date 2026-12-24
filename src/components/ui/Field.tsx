import type { InputHTMLAttributes } from "react";

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  helperText?: string;
  error?: string;
}

/**
 * Accessible labeled input field. Links helper text and errors via aria-describedby.
 */
export function Field({
  id,
  label,
  helperText,
  error,
  className = "",
  ...props
}: FieldProps) {
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[var(--text-sm)] font-semibold text-[var(--text)]"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`min-h-[var(--tap-min)] w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3.5 py-2.5 text-[var(--text-body)] text-[var(--text)] placeholder:text-[var(--text-muted)] ${
          error
            ? "border-[var(--status-reopened-fg)]"
            : "border-[var(--border-strong)]"
        } ${className}`}
        {...props}
      />
      {helperText && (
        <p id={helperId} className="text-[var(--text-xs)] text-[var(--text-muted)]">
          {helperText}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
