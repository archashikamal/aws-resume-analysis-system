import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export type ButtonVariant = "primary" | "secondary" | "link";
export type ButtonSize = "sm" | "md";

interface StyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

const base =
  "inline-flex items-center gap-2 font-sans font-medium transition-colors duration-150 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper hover:bg-pen active:bg-pen-deep",
  secondary:
    "border border-ink text-ink hover:bg-ink hover:text-paper active:bg-ink active:text-paper",
  link:
    "px-0 text-ink underline decoration-pen decoration-2 underline-offset-4 " +
    "hover:bg-pen-wash",
};

const sizes: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-5 py-2.5 text-[0.9375rem]",
};

/** Class string for anything that should look like a Button (e.g. a router <Link>). */
export function buttonClasses({ variant = "primary", size = "md", className }: StyleOptions = {}) {
  return cn(base, variants[variant], variant === "link" ? "py-0.5" : sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, StyleOptions {}

export function Button({ variant, size, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...rest} />;
}
