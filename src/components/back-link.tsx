import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink({ href, label = "Go back", className = "" }: { href: string; label?: string; className?: string }) {
  return <Link className={`back-icon-link ${className}`} href={href} aria-label={label} title={label}>
    <ArrowLeft aria-hidden="true" className="size-5" />
    <span className="sr-only">{label}</span>
  </Link>;
}
