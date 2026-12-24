import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "sm";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)] active:bg-[var(--brand-active)]",
  secondary:
    "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]",
  ghost:
    "bg-transparent text-[var(--text)] hover:bg-[var(--surface-subtle)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[var(--tap-min)] px-4 py-2 text-[var(--text-sm)]",
  sm: "min-h-10 px-3 py-1.5 text-[var(--text-sm)]",
};

/**
 * Reusable button primitive. Never wraps text, keeps >=44px tap target for default size.
 */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] font-semibold transition-[transform,opacity,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
