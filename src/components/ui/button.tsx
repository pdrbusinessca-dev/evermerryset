import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "inverse" | "ghost-dark";

/* Capsule controls on the shared glass material (globals.css). */
const base = "inline-flex min-h-12 items-center justify-center rounded-full px-7 text-base font-semibold glass-press disabled:cursor-not-allowed";

const styles: Record<Variant, string> = {
  // Christmas-red glass, with a light sweep on hover
  primary: "glass-red btn-sheen",
  // clear glass on cream
  secondary: "glass glass-hover text-ink disabled:text-muted",
  // bright glass on dark surfaces
  inverse: "glass glass-hover text-night [--glass-light-fill:rgb(255_255_255/0.9)] [--glass-light-fill-hover:rgb(255_255_255/1)]",
  // clear film on dark surfaces
  "ghost-dark": "glass-dark glass-hover text-snow",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${styles[variant]} ${className}`} {...props} />;
}
